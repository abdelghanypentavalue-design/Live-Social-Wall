import QRCode from 'qrcode';
import { config } from '../config/index.js';
import { localStore } from '../dev/local-store.js';
import { getSupabaseAdmin } from '../lib/supabase.js';
import { Event, AuthUser, EventStatus } from '../types/index.js';
import { createAuditLog, recordAnalytics } from './audit.service.js';

export class EventService {
  async list(user: AuthUser, clientId?: string): Promise<Event[]> {
    if (config.useLocalDev) {
      if (user.role !== 'super_admin') {
        return user.clientId ? localStore.listEvents(user.clientId) : [];
      }
      return localStore.listEvents(clientId);
    }

    const supabase = getSupabaseAdmin();
    let query = supabase.from('events').select('*').order('created_at', { ascending: false });

    if (user.role !== 'super_admin') {
      if (user.clientId) {
        query = query.eq('client_id', user.clientId);
      } else {
        return [];
      }
    } else if (clientId) {
      query = query.eq('client_id', clientId);
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return data || [];
  }

  async getBySlug(slug: string): Promise<Event | null> {
    if (config.useLocalDev) return localStore.getEventBySlug(slug);

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase.from('events').select('*').eq('slug', slug).single();
    if (error) return null;
    return data;
  }

  async getById(id: string): Promise<Event | null> {
    if (config.useLocalDev) return localStore.getEventById(id);

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase.from('events').select('*').eq('id', id).single();
    if (error) return null;
    return data;
  }

  async create(input: Partial<Event> & { client_id: string }, userId: string): Promise<Event> {
    if (config.useLocalDev) {
      return localStore.createEvent(input);
    }

    const supabase = getSupabaseAdmin();
    const slug = input.slug || input.name?.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '') || '';

    const eventUrl = `${config.frontendUrl}/event/${slug}`;
    const submissionUrl = `${config.frontendUrl}/submit/${slug}`;

    const qrCodeDataUrl = await QRCode.toDataURL(submissionUrl, {
      width: 512,
      margin: 2,
      color: { dark: '#4C1D95', light: '#FFFFFF' },
    });

    const { data, error } = await supabase
      .from('events')
      .insert({
        client_id: input.client_id,
        name: input.name,
        slug,
        description: input.description,
        logo_url: input.logo_url,
        frame_url: input.frame_url,
        frame_config: input.frame_config || {},
        hashtag: input.hashtag,
        theme: input.theme || {},
        colors: input.colors || { primary: '#4C1D95', secondary: '#7C3AED', accent: '#A78BFA', background: '#0F0A1A' },
        event_url: eventUrl,
        submission_url: submissionUrl,
        qr_code_url: qrCodeDataUrl,
        status: input.status || 'draft',
        start_date: input.start_date,
        end_date: input.end_date,
        auto_approval_minutes: input.auto_approval_minutes ?? config.autoApprovalMinutes,
        moderation_rules: input.moderation_rules || {},
        wall_settings: input.wall_settings || { orientation: 'landscape', layout: 'masonry', animationSpeed: 'normal', showHashtag: true },
        branding: input.branding || {},
        settings: input.settings || {},
        created_by: userId,
      })
      .select()
      .single();

    if (error) throw new Error(error.message);

    await createAuditLog({
      userId,
      action: 'event.create',
      entityType: 'event',
      entityId: data.id,
      eventId: data.id,
      clientId: input.client_id,
      newValues: data as unknown as Record<string, unknown>,
    });

    return data;
  }

  async update(id: string, input: Partial<Event>, userId: string): Promise<Event> {
    if (config.useLocalDev) {
      const existing = localStore.getEventById(id);
      if (!existing) throw new Error('Event not found');
      const updates = { ...input };
      if (input.slug && input.slug !== existing.slug) {
        updates.event_url = `${config.frontendUrl}/event/${input.slug}`;
        updates.submission_url = `${config.frontendUrl}/submit/${input.slug}`;
        updates.qr_code_url = await QRCode.toDataURL(updates.submission_url, {
          width: 512,
          margin: 2,
          color: { dark: '#4C1D95', light: '#FFFFFF' },
        });
      }
      return localStore.updateEvent(id, updates);
    }

    const supabase = getSupabaseAdmin();
    const existing = await this.getById(id);
    if (!existing) throw new Error('Event not found');

    const updates: Record<string, unknown> = { ...input };
    delete updates.id;
    delete updates.client_id;

    if (input.slug && input.slug !== existing.slug) {
      updates.event_url = `${config.frontendUrl}/event/${input.slug}`;
      updates.submission_url = `${config.frontendUrl}/submit/${input.slug}`;
      updates.qr_code_url = await QRCode.toDataURL(updates.submission_url as string, {
        width: 512,
        margin: 2,
        color: { dark: '#4C1D95', light: '#FFFFFF' },
      });
    }

    const { data, error } = await supabase.from('events').update(updates).eq('id', id).select().single();
    if (error) throw new Error(error.message);

    await createAuditLog({
      userId,
      action: 'event.update',
      entityType: 'event',
      entityId: id,
      eventId: id,
      clientId: existing.client_id,
      oldValues: existing as unknown as Record<string, unknown>,
      newValues: data as unknown as Record<string, unknown>,
    });

    return data;
  }

  async updateStatus(id: string, status: EventStatus, userId: string): Promise<Event> {
    return this.update(id, { status }, userId);
  }

  async incrementViewCount(id: string): Promise<void> {
    if (config.useLocalDev) {
      localStore.incrementEventViews(id);
      return;
    }

    const supabase = getSupabaseAdmin();
    const event = await this.getById(id);
    if (!event) return;

    await supabase
      .from('events')
      .update({ view_count: (event.view_count || 0) + 1 })
      .eq('id', id);

    await recordAnalytics(id, 'wall_view', 1, {}, event.client_id);
  }

  async delete(id: string, userId: string): Promise<void> {
    if (config.useLocalDev) {
      localStore.deleteEvent(id);
      return;
    }

    const supabase = getSupabaseAdmin();
    const existing = await this.getById(id);
    if (!existing) throw new Error('Event not found');

    const { error } = await supabase.from('events').delete().eq('id', id);
    if (error) throw new Error(error.message);

    await createAuditLog({
      userId,
      action: 'event.delete',
      entityType: 'event',
      entityId: id,
      eventId: id,
      clientId: existing.client_id,
    });
  }

  async regenerateQR(id: string, userId: string): Promise<Event> {
    const event = await this.getById(id);
    if (!event) throw new Error('Event not found');

    const qrCodeDataUrl = await QRCode.toDataURL(event.submission_url || `${config.frontendUrl}/submit/${event.slug}`, {
      width: 512,
      margin: 2,
      color: { dark: event.colors?.primary || '#4C1D95', light: '#FFFFFF' },
    });

    return this.update(id, { qr_code_url: qrCodeDataUrl }, userId);
  }
}

export const eventService = new EventService();
