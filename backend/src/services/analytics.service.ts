import { config } from '../config/index.js';
import { localStore } from '../dev/local-store.js';
import { getSupabaseAdmin } from '../lib/supabase.js';
import { AnalyticsSummary, PlatformAnalytics, ContentType } from '../types/index.js';

export class AnalyticsService {
  async getEventAnalytics(eventId: string): Promise<AnalyticsSummary> {
    if (config.useLocalDev) return localStore.getEventAnalytics(eventId);

    const supabase = getSupabaseAdmin();

    const { data: submissions } = await supabase
      .from('submissions')
      .select('status, content_type, contributor_name, created_at')
      .eq('event_id', eventId);

    const all = submissions || [];
    const approved = all.filter((s) => ['approved', 'pinned', 'featured'].includes(s.status));
    const rejected = all.filter((s) => s.status === 'rejected');
    const pending = all.filter((s) => s.status === 'pending');

    const mediaBreakdown: Record<string, number> = {};
    for (const s of all) {
      mediaBreakdown[s.content_type] = (mediaBreakdown[s.content_type] || 0) + 1;
    }

    const contributorMap: Record<string, number> = {};
    for (const s of all) {
      const name = s.contributor_name || 'Anonymous';
      contributorMap[name] = (contributorMap[name] || 0) + 1;
    }

    const topContributors = Object.entries(contributorMap)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    const hourMap: Record<string, number> = {};
    const dayMap: Record<string, number> = {};
    for (const s of all) {
      const date = new Date(s.created_at);
      const hourKey = `${date.toISOString().slice(0, 13)}:00`;
      const dayKey = date.toISOString().slice(0, 10);
      hourMap[hourKey] = (hourMap[hourKey] || 0) + 1;
      dayMap[dayKey] = (dayMap[dayKey] || 0) + 1;
    }

    const { data: event } = await supabase.from('events').select('view_count').eq('id', eventId).single();

    const { count: activeUsers } = await supabase
      .from('analytics_events')
      .select('*', { count: 'exact', head: true })
      .eq('event_id', eventId)
      .eq('metric_type', 'wall_view')
      .gte('recorded_at', new Date(Date.now() - 3600000).toISOString());

    return {
      totalContent: all.length,
      approvedContent: approved.length,
      rejectedContent: rejected.length,
      pendingContent: pending.length,
      activeUsers: activeUsers || 0,
      uploadsPerHour: Object.entries(hourMap).map(([hour, count]) => ({ hour, count })).slice(-24),
      uploadsPerDay: Object.entries(dayMap).map(([day, count]) => ({ day, count })).slice(-30),
      topContributors,
      mediaTypeBreakdown: mediaBreakdown as Record<ContentType, number>,
      mostActivePeriods: Object.entries(hourMap)
        .map(([period, count]) => ({ period, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5),
      viewCount: event?.view_count || 0,
    };
  }

  async getPlatformAnalytics(): Promise<PlatformAnalytics> {
    if (config.useLocalDev) return localStore.getPlatformAnalytics();

    const supabase = getSupabaseAdmin();

    const { count: totalClients } = await supabase.from('clients').select('*', { count: 'exact', head: true });
    const { count: totalEvents } = await supabase.from('events').select('*', { count: 'exact', head: true });
    const { count: totalContent } = await supabase.from('submissions').select('*', { count: 'exact', head: true });
    const { count: activeEvents } = await supabase.from('events').select('*', { count: 'exact', head: true }).eq('status', 'active');

    const { data: events } = await supabase.from('events').select('view_count');
    const totalViews = (events || []).reduce((sum, e) => sum + (e.view_count || 0), 0);

    const now = new Date();
    const growthMetrics = [];
    for (let i = 5; i >= 0; i--) {
      const monthStart = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthEnd = new Date(now.getFullYear(), now.getMonth() - i + 1, 0);
      const period = monthStart.toISOString().slice(0, 7);

      const { count: clients } = await supabase
        .from('clients')
        .select('*', { count: 'exact', head: true })
        .lte('created_at', monthEnd.toISOString());

      const { count: eventsCount } = await supabase
        .from('events')
        .select('*', { count: 'exact', head: true })
        .lte('created_at', monthEnd.toISOString());

      const { count: content } = await supabase
        .from('submissions')
        .select('*', { count: 'exact', head: true })
        .lte('created_at', monthEnd.toISOString());

      growthMetrics.push({
        period,
        clients: clients || 0,
        events: eventsCount || 0,
        content: content || 0,
      });
    }

    return {
      totalClients: totalClients || 0,
      totalEvents: totalEvents || 0,
      totalContent: totalContent || 0,
      totalViews,
      activeEvents: activeEvents || 0,
      growthMetrics,
    };
  }
}

export const analyticsService = new AnalyticsService();
