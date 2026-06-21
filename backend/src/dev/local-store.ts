import { v4 as uuidv4 } from 'uuid';
import QRCode from 'qrcode';
import { config } from '../config/index.js';
import {
  Client,
  Event,
  Submission,
  ApprovalQueueItem,
  ContentType,
  EventStatus,
  ContentStatus,
  AnalyticsSummary,
  PlatformAnalytics,
} from '../types/index.js';

export const LOCAL_ADMIN_ID = '00000000-0000-0000-0000-000000000001';
export const LOCAL_CLIENT_ID = '11111111-1111-1111-1111-111111111111';
export const LOCAL_EVENT_ID = '22222222-2222-2222-2222-222222222222';

const now = () => new Date().toISOString();

function defaultEvent(overrides: Partial<Event> = {}): Event {
  return {
    id: LOCAL_EVENT_ID,
    client_id: LOCAL_CLIENT_ID,
    name: 'Shutter Expo 2026',
    slug: 'shutterexpo',
    description: 'Demo event for local development',
    hashtag: 'ShutterExpo',
    theme: {},
    colors: {
      primary: '#4C1D95',
      secondary: '#7C3AED',
      accent: '#A78BFA',
      background: '#0F0A1A',
    },
    event_url: `${config.frontendUrl}/event/shutterexpo`,
    submission_url: `${config.frontendUrl}/submit/shutterexpo`,
    qr_code_url: '',
    status: 'active',
    auto_approval_minutes: 10,
    moderation_rules: {},
    wall_settings: {
      orientation: 'landscape',
      layout: 'masonry',
      animationSpeed: 'normal',
      showHashtag: true,
    },
    branding: {},
    frame_config: {},
    settings: {},
    view_count: 0,
    created_at: now(),
    updated_at: now(),
    ...overrides,
  };
}

class LocalStore {
  clients: Map<string, Client> = new Map();
  events: Map<string, Event> = new Map();
  submissions: Map<string, Submission> = new Map();
  approvalQueue: ApprovalQueueItem[] = [];
  queueCounter = 0;
  archives: Map<string, Record<string, unknown>> = new Map();
  analytics: Array<{ event_id?: string; metric_type: string; recorded_at: string }> = [];
  notifications: Array<{
    id: string;
    user_id: string;
    event_id?: string;
    type: string;
    title: string;
    message?: string;
    is_read: boolean;
    created_at: string;
  }> = [];

  constructor() {
    this.seedSync();
    void this.generateDemoQr();
  }

  private seedSync() {
    const client: Client = {
      id: LOCAL_CLIENT_ID,
      name: 'Shutter Studio',
      slug: 'shutter-studio',
      primary_color: '#4C1D95',
      secondary_color: '#7C3AED',
      accent_color: '#A78BFA',
      theme: {},
      typography: {},
      contact_email: config.admin.email,
      is_active: true,
      settings: {},
      created_at: now(),
      updated_at: now(),
    };
    this.clients.set(client.id, client);

    const event = defaultEvent();
    this.events.set(event.id, event);

    const demoSubmission: Submission = {
      id: uuidv4(),
      event_id: LOCAL_EVENT_ID,
      queue_position: 1,
      content_type: 'text',
      status: 'approved',
      text_content: 'Welcome to Shutter Studio Live Social Wall! 🎉',
      media_urls: [],
      contributor_name: 'Shutter Studio',
      media_source: 'submission',
      metadata: {},
      auto_approved: false,
      is_pinned: false,
      is_featured: false,
      view_count: 0,
      approved_at: now(),
      created_at: now(),
      updated_at: now(),
    };
    this.submissions.set(demoSubmission.id, demoSubmission);
    this.queueCounter = 1;

    this.notifications = [
      {
        id: uuidv4(),
        user_id: LOCAL_ADMIN_ID,
        event_id: LOCAL_EVENT_ID,
        type: 'welcome',
        title: 'Welcome to Shutter Studio',
        message: 'Your dashboard is ready. Demo event "Shutter Expo 2026" is live.',
        is_read: false,
        created_at: now(),
      },
      {
        id: uuidv4(),
        user_id: LOCAL_ADMIN_ID,
        event_id: LOCAL_EVENT_ID,
        type: 'new_submission',
        title: 'Demo Content Live',
        message: 'Welcome post is showing on the live wall.',
        is_read: false,
        created_at: now(),
      },
    ];
  }

  private async generateDemoQr() {
    const event = this.events.get(LOCAL_EVENT_ID);
    if (!event?.submission_url) return;
    event.qr_code_url = await QRCode.toDataURL(event.submission_url, {
      width: 512,
      margin: 2,
      color: { dark: '#4C1D95', light: '#FFFFFF' },
    });
  }

  // Clients
  listClients(clientId?: string): Client[] {
    const all = Array.from(this.clients.values()).sort(
      (a, b) => b.created_at.localeCompare(a.created_at)
    );
    return clientId ? all.filter((c) => c.id === clientId) : all;
  }

  getClient(id: string): Client | null {
    return this.clients.get(id) || null;
  }

  createClient(input: Partial<Client>): Client {
    const client: Client = {
      id: uuidv4(),
      name: input.name || 'New Client',
      slug: input.slug || `client-${Date.now()}`,
      primary_color: input.primary_color || '#4C1D95',
      secondary_color: input.secondary_color || '#7C3AED',
      accent_color: input.accent_color || '#A78BFA',
      theme: input.theme || {},
      typography: input.typography || {},
      contact_email: input.contact_email,
      contact_phone: input.contact_phone,
      is_active: true,
      settings: input.settings || {},
      created_at: now(),
      updated_at: now(),
    };
    this.clients.set(client.id, client);
    return client;
  }

  updateClient(id: string, input: Partial<Client>): Client {
    const existing = this.getClient(id);
    if (!existing) throw new Error('Client not found');
    const updated = { ...existing, ...input, updated_at: now() };
    this.clients.set(id, updated);
    return updated;
  }

  deleteClient(id: string): void {
    this.clients.delete(id);
  }

  // Events
  listEvents(clientId?: string): Event[] {
    const all = Array.from(this.events.values()).sort(
      (a, b) => b.created_at.localeCompare(a.created_at)
    );
    return clientId ? all.filter((e) => e.client_id === clientId) : all;
  }

  getEventById(id: string): Event | null {
    return this.events.get(id) || null;
  }

  getEventBySlug(slug: string): Event | null {
    return Array.from(this.events.values()).find((e) => e.slug === slug) || null;
  }

  async createEvent(input: Partial<Event> & { client_id: string }): Promise<Event> {
    const slug = input.slug || input.name?.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '') || '';
    const eventUrl = `${config.frontendUrl}/event/${slug}`;
    const submissionUrl = `${config.frontendUrl}/submit/${slug}`;
    const qrCodeDataUrl = await QRCode.toDataURL(submissionUrl, {
      width: 512,
      margin: 2,
      color: { dark: '#4C1D95', light: '#FFFFFF' },
    });

    const event: Event = {
      id: uuidv4(),
      client_id: input.client_id,
      name: input.name || 'New Event',
      slug,
      description: input.description,
      logo_url: input.logo_url,
      frame_url: input.frame_url,
      frame_config: input.frame_config || {},
      hashtag: input.hashtag,
      theme: input.theme || {},
      colors: input.colors || {
        primary: '#4C1D95',
        secondary: '#7C3AED',
        accent: '#A78BFA',
        background: '#0F0A1A',
      },
      event_url: eventUrl,
      submission_url: submissionUrl,
      qr_code_url: qrCodeDataUrl,
      status: input.status || 'draft',
      start_date: input.start_date,
      end_date: input.end_date,
      auto_approval_minutes: input.auto_approval_minutes ?? config.autoApprovalMinutes,
      moderation_rules: input.moderation_rules || {},
      wall_settings: input.wall_settings || {
        orientation: 'landscape',
        layout: 'masonry',
        animationSpeed: 'normal',
        showHashtag: true,
      },
      branding: input.branding || {},
      settings: input.settings || {},
      view_count: 0,
      created_at: now(),
      updated_at: now(),
    };
    this.events.set(event.id, event);
    return event;
  }

  updateEvent(id: string, input: Partial<Event>): Event {
    const existing = this.getEventById(id);
    if (!existing) throw new Error('Event not found');
    const updated = { ...existing, ...input, updated_at: now() };
    this.events.set(id, updated);
    return updated;
  }

  deleteEvent(id: string): void {
    this.events.delete(id);
  }

  incrementEventViews(id: string): void {
    const event = this.getEventById(id);
    if (event) {
      event.view_count += 1;
      this.analytics.push({ event_id: id, metric_type: 'wall_view', recorded_at: now() });
    }
  }

  // Submissions
  createSubmission(input: {
    eventId: string;
    contentType: ContentType;
    textContent?: string;
    mediaUrls?: string[];
    contributorName?: string;
    contributorEmail?: string;
  }): Submission {
    this.queueCounter += 1;
    const submission: Submission = {
      id: uuidv4(),
      event_id: input.eventId,
      queue_position: this.queueCounter,
      content_type: input.contentType,
      status: 'pending',
      text_content: input.textContent,
      media_urls: input.mediaUrls || [],
      contributor_name: input.contributorName,
      contributor_email: input.contributorEmail,
      media_source: 'submission',
      metadata: {},
      auto_approved: false,
      is_pinned: false,
      is_featured: false,
      view_count: 0,
      created_at: now(),
      updated_at: now(),
    };
    this.submissions.set(submission.id, submission);
    this.approvalQueue.push({
      id: uuidv4(),
      event_id: input.eventId,
      submission_id: submission.id,
      queue_position: submission.queue_position,
      is_current: this.approvalQueue.filter((q) => q.event_id === input.eventId && !q.processed_at).length === 0,
      created_at: now(),
      submission,
    });
    this.analytics.push({ event_id: input.eventId, metric_type: 'submission_created', recorded_at: now() });
    return submission;
  }

  getApprovedSubmissions(eventId: string, limit = 100): Submission[] {
    return Array.from(this.submissions.values())
      .filter((s) => s.event_id === eventId && ['approved', 'pinned', 'featured'].includes(s.status))
      .sort((a, b) => {
        if (a.is_pinned !== b.is_pinned) return a.is_pinned ? -1 : 1;
        if (a.is_featured !== b.is_featured) return a.is_featured ? -1 : 1;
        return (b.approved_at || b.created_at).localeCompare(a.approved_at || a.created_at);
      })
      .slice(0, limit);
  }

  getQueue(eventId: string): ApprovalQueueItem[] {
    return this.approvalQueue
      .filter((q) => q.event_id === eventId && !q.processed_at)
      .sort((a, b) => a.queue_position - b.queue_position)
      .map((q) => ({
        ...q,
        submission: this.submissions.get(q.submission_id),
      }));
  }

  updateSubmission(id: string, updates: Partial<Submission>): Submission {
    const existing = this.submissions.get(id);
    if (!existing) throw new Error('Submission not found');
    const updated = { ...existing, ...updates, updated_at: now() };
    this.submissions.set(id, updated);
    return updated;
  }

  processQueueItem(submissionId: string): void {
    const item = this.approvalQueue.find((q) => q.submission_id === submissionId);
    if (item) item.processed_at = now();
  }

  processAutoApprovals(): number {
    let count = 0;
    for (const event of this.events.values()) {
      if (event.status !== 'active') continue;
      const cutoff = Date.now() - event.auto_approval_minutes * 60 * 1000;
      const pending = Array.from(this.submissions.values())
        .filter((s) => s.event_id === event.id && s.status === 'pending' && new Date(s.created_at).getTime() < cutoff);

      for (const submission of pending) {
        this.updateSubmission(submission.id, {
          status: 'approved',
          approved_at: now(),
          auto_approved: true,
        });
        this.processQueueItem(submission.id);
        count++;
      }
    }
    return count;
  }

  processExpiredScheduledContent(): void {
    const ts = now();
    for (const submission of this.submissions.values()) {
      if (submission.is_pinned && submission.pin_expires_at && submission.pin_expires_at < ts) {
        this.updateSubmission(submission.id, { is_pinned: false, status: 'approved' });
      }
      if (submission.is_featured && submission.feature_expires_at && submission.feature_expires_at < ts) {
        this.updateSubmission(submission.id, { is_featured: false, status: 'approved' });
      }
    }
  }

  getEventAnalytics(eventId: string): AnalyticsSummary {
    const all = Array.from(this.submissions.values()).filter((s) => s.event_id === eventId);
    const approved = all.filter((s) => ['approved', 'pinned', 'featured'].includes(s.status));
    const rejected = all.filter((s) => s.status === 'rejected');
    const pending = all.filter((s) => s.status === 'pending');
    const event = this.getEventById(eventId);

    const mediaBreakdown: Record<string, number> = {};
    const contributorMap: Record<string, number> = {};
    for (const s of all) {
      mediaBreakdown[s.content_type] = (mediaBreakdown[s.content_type] || 0) + 1;
      const name = s.contributor_name || 'Anonymous';
      contributorMap[name] = (contributorMap[name] || 0) + 1;
    }

    return {
      totalContent: all.length,
      approvedContent: approved.length,
      rejectedContent: rejected.length,
      pendingContent: pending.length,
      activeUsers: this.analytics.filter((a) => a.event_id === eventId && a.metric_type === 'wall_view').length,
      uploadsPerHour: [],
      uploadsPerDay: [],
      topContributors: Object.entries(contributorMap)
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count),
      mediaTypeBreakdown: mediaBreakdown as AnalyticsSummary['mediaTypeBreakdown'],
      mostActivePeriods: [],
      viewCount: event?.view_count || 0,
    };
  }

  getPlatformAnalytics(): PlatformAnalytics {
    return {
      totalClients: this.clients.size,
      totalEvents: this.events.size,
      totalContent: this.submissions.size,
      totalViews: Array.from(this.events.values()).reduce((sum, e) => sum + e.view_count, 0),
      activeEvents: Array.from(this.events.values()).filter((e) => e.status === 'active').length,
      growthMetrics: [
        {
          period: new Date().toISOString().slice(0, 7),
          clients: this.clients.size,
          events: this.events.size,
          content: this.submissions.size,
        },
      ],
    };
  }

  createArchive(eventId: string): Record<string, unknown> {
    const event = this.getEventById(eventId);
    if (!event) throw new Error('Event not found');
    const approved = this.getApprovedSubmissions(eventId, 10000);
    const archive = {
      event_id: eventId,
      archive_slug: event.slug,
      archive_url: `${config.archiveBaseUrl}/event/${event.slug}`,
      total_content: approved.length,
      total_photos: approved.filter((s) => s.content_type === 'image').length,
      total_videos: approved.filter((s) => s.content_type === 'video').length,
      total_text: approved.filter((s) => s.content_type === 'text').length,
      statistics: this.getEventAnalytics(eventId),
      highlights: approved.slice(0, 10).map((s) => ({
        id: s.id,
        type: s.content_type,
        text: s.text_content,
        media: s.media_urls,
        contributor: s.contributor_name,
      })),
      snapshot_data: { event, submissions: approved },
    };
    this.archives.set(event.slug, archive);
    this.updateEvent(eventId, {
      status: 'archived' as EventStatus,
      archive_url: archive.archive_url as string,
      archived_at: now(),
    });
    return archive;
  }

  getArchive(slug: string): Record<string, unknown> | null {
    return this.archives.get(slug) || null;
  }

  getNotifications(userId: string, unreadOnly = false) {
    return this.notifications
      .filter((n) => n.user_id === userId && (!unreadOnly || !n.is_read))
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  markNotificationRead(notificationId: string, userId: string): void {
    const notification = this.notifications.find((n) => n.id === notificationId && n.user_id === userId);
    if (notification) notification.is_read = true;
  }

  addNotification(input: {
    userId: string;
    eventId?: string;
    type: string;
    title: string;
    message?: string;
  }): void {
    this.notifications.unshift({
      id: uuidv4(),
      user_id: input.userId,
      event_id: input.eventId,
      type: input.type,
      title: input.title,
      message: input.message,
      is_read: false,
      created_at: now(),
    });
  }
}

export const localStore = new LocalStore();
