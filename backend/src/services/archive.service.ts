import { config } from '../config/index.js';
import { localStore } from '../dev/local-store.js';
import { getSupabaseAdmin } from '../lib/supabase.js';
import { createAuditLog } from './audit.service.js';
import { analyticsService } from './analytics.service.js';

export class ArchiveService {
  async archiveEvent(eventId: string, userId: string): Promise<{ archiveUrl: string; archive: Record<string, unknown> }> {
    if (config.useLocalDev) {
      const archive = localStore.createArchive(eventId);
      return { archiveUrl: archive.archive_url as string, archive };
    }

    const supabase = getSupabaseAdmin();

    const { data: event } = await supabase.from('events').select('*').eq('id', eventId).single();
    if (!event) throw new Error('Event not found');

    const { data: submissions } = await supabase
      .from('submissions')
      .select('*')
      .eq('event_id', eventId)
      .in('status', ['approved', 'pinned', 'featured'])
      .order('created_at', { ascending: true });

    const approved = submissions || [];
    const analytics = await analyticsService.getEventAnalytics(eventId);

    const archiveSlug = event.slug;
    const archiveUrl = `${config.archiveBaseUrl}/event/${archiveSlug}`;

    const statistics = {
      totalContent: analytics.totalContent,
      approvedContent: analytics.approvedContent,
      rejectedContent: analytics.rejectedContent,
      viewCount: analytics.viewCount,
      topContributors: analytics.topContributors.slice(0, 5),
      mediaBreakdown: analytics.mediaTypeBreakdown,
    };

    const highlights = approved
      .filter((s) => s.is_pinned || s.is_featured || (s.view_count || 0) > 10)
      .slice(0, 20)
      .map((s) => ({
        id: s.id,
        type: s.content_type,
        text: s.text_content,
        media: s.media_urls,
        contributor: s.contributor_name,
      }));

    const { data: archive, error } = await supabase
      .from('event_archives')
      .upsert({
        event_id: eventId,
        archive_slug: archiveSlug,
        archive_url: archiveUrl,
        total_content: approved.length,
        total_photos: approved.filter((s) => s.content_type === 'image').length,
        total_videos: approved.filter((s) => s.content_type === 'video').length,
        total_text: approved.filter((s) => s.content_type === 'text').length,
        statistics,
        highlights,
        snapshot_data: { event, submissions: approved },
      })
      .select()
      .single();

    if (error) throw new Error(error.message);

    await supabase
      .from('events')
      .update({
        status: 'archived',
        archive_url: archiveUrl,
        archived_at: new Date().toISOString(),
      })
      .eq('id', eventId);

    await createAuditLog({
      userId,
      action: 'event.archive',
      entityType: 'event',
      entityId: eventId,
      eventId,
      clientId: event.client_id,
      newValues: { archiveUrl },
    });

    return { archiveUrl, archive };
  }

  async getArchive(slug: string): Promise<Record<string, unknown> | null> {
    if (config.useLocalDev) return localStore.getArchive(slug);

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('event_archives')
      .select('*, event:events(*)')
      .eq('archive_slug', slug)
      .single();

    if (error) return null;
    return data;
  }
}

export const archiveService = new ArchiveService();
