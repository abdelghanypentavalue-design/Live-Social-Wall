import { config } from '../config/index.js';
import { localStore, LOCAL_ADMIN_ID } from '../dev/local-store.js';
import { getSupabaseAdmin } from '../lib/supabase.js';

export class NotificationService {
  async notifyNewSubmission(eventId: string, submissionId: string): Promise<void> {
    if (config.useLocalDev) {
      const event = localStore.getEventById(eventId);
      localStore.addNotification({
        userId: LOCAL_ADMIN_ID,
        eventId,
        type: 'new_submission',
        title: 'New Submission',
        message: `New content submitted to ${event?.name || 'an event'}`,
      });
      return;
    }

    const supabase = getSupabaseAdmin();

    const { data: event } = await supabase.from('events').select('name, client_id').eq('id', eventId).single();
    if (!event) return;

    const { data: admins } = await supabase
      .from('profiles')
      .select('id')
      .or(`role.eq.super_admin,and(role.eq.client_admin,client_id.eq.${event.client_id})`);

    const notifications = (admins || []).map((admin) => ({
      user_id: admin.id,
      event_id: eventId,
      type: 'new_submission',
      title: 'New Submission',
      message: `New content submitted to ${event.name}`,
      data: { submissionId, eventId },
    }));

    if (notifications.length > 0) {
      await supabase.from('notifications').insert(notifications);
    }
  }

  async notifyContentApproved(eventId: string, submissionId: string): Promise<void> {
    if (config.useLocalDev) {
      localStore.addNotification({
        userId: LOCAL_ADMIN_ID,
        eventId,
        type: 'content_approved',
        title: 'Content Approved',
        message: 'Content is now live on the event wall.',
      });
      return;
    }

    const supabase = getSupabaseAdmin();
    const { data: admins } = await supabase
      .from('profiles')
      .select('id')
      .in('role', ['super_admin', 'client_admin', 'event_admin']);

    const notifications = (admins || []).map((admin) => ({
      user_id: admin.id,
      event_id: eventId,
      type: 'content_approved',
      title: 'Content Approved',
      message: 'Content is now live on the event wall.',
      data: { submissionId, eventId },
    }));

    if (notifications.length > 0) {
      await supabase.from('notifications').insert(notifications);
    }
  }

  async getForUser(userId: string, unreadOnly = false): Promise<unknown[]> {
    if (config.useLocalDev) {
      return localStore.getNotifications(userId, unreadOnly);
    }

    const supabase = getSupabaseAdmin();
    let query = supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(50);

    if (unreadOnly) query = query.eq('is_read', false);

    const { data } = await query;
    return data || [];
  }

  async markAsRead(notificationId: string, userId: string): Promise<void> {
    if (config.useLocalDev) {
      localStore.markNotificationRead(notificationId, userId);
      return;
    }

    const supabase = getSupabaseAdmin();
    await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', notificationId)
      .eq('user_id', userId);
  }
}

export const notificationService = new NotificationService();
