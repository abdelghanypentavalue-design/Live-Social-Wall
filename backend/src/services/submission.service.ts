import fs from 'fs/promises';
import path from 'path';
import { config } from '../config/index.js';
import { localStore } from '../dev/local-store.js';
import { getSupabaseAdmin } from '../lib/supabase.js';
import { Submission, ContentType, ApprovalQueueItem } from '../types/index.js';
import { sanitizeText, detectContentType, moderationProvider } from '../lib/validation.js';
import { createAuditLog, recordAnalytics } from './audit.service.js';
import { notificationService } from './notification.service.js';
import { logger } from '../lib/logger.js';

export class SubmissionService {
  async submit(input: {
    eventId: string;
    textContent?: string;
    contributorName?: string;
    contributorEmail?: string;
    mediaUrls?: string[];
    contentType?: ContentType;
    ipAddress?: string;
  }): Promise<{ submission: Submission; message: string }> {
    const event = config.useLocalDev
      ? localStore.getEventById(input.eventId)
      : (await getSupabaseAdmin().from('events').select('*').eq('id', input.eventId).eq('status', 'active').single()).data;

    if (!event || event.status !== 'active') throw new Error('Event not found or not active');

    const sanitizedText = input.textContent ? sanitizeText(input.textContent) : undefined;
    const moderation = await moderationProvider.moderate(
      { text: sanitizedText, mediaUrls: input.mediaUrls },
      event.moderation_rules
    );

    if (!moderation.passed) {
      throw new Error(`Content rejected by moderation: ${moderation.violations.join(', ')}`);
    }

    const contentType = input.contentType || (input.mediaUrls?.length ? 'mixed' : 'text');

    if (config.useLocalDev) {
      const submission = localStore.createSubmission({
        eventId: input.eventId,
        contentType,
        textContent: sanitizedText,
        mediaUrls: input.mediaUrls,
        contributorName: input.contributorName ? sanitizeText(input.contributorName) : undefined,
        contributorEmail: input.contributorEmail,
      });
      return {
        submission,
        message: 'Your content has been submitted successfully and is waiting for approval.',
      };
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('submissions')
      .insert({
        event_id: input.eventId,
        content_type: contentType,
        status: 'pending',
        text_content: sanitizedText,
        media_urls: input.mediaUrls || [],
        contributor_name: input.contributorName ? sanitizeText(input.contributorName) : undefined,
        contributor_email: input.contributorEmail,
        contributor_ip: input.ipAddress,
        media_source: 'submission',
      })
      .select()
      .single();

    if (error) throw new Error(error.message);

    await recordAnalytics(input.eventId, 'submission_created', 1, { contentType }, event.client_id);
    await notificationService.notifyNewSubmission(input.eventId, data.id);

    return {
      submission: data,
      message: 'Your content has been submitted successfully and is waiting for approval.',
    };
  }

  async getApprovedForWall(eventId: string, limit = 100): Promise<Submission[]> {
    if (config.useLocalDev) return localStore.getApprovedSubmissions(eventId, limit);

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('submissions')
      .select('*')
      .eq('event_id', eventId)
      .in('status', ['approved', 'pinned', 'featured'])
      .order('is_pinned', { ascending: false })
      .order('is_featured', { ascending: false })
      .order('approved_at', { ascending: false })
      .limit(limit);

    if (error) throw new Error(error.message);
    return data || [];
  }

  async getQueue(eventId: string): Promise<ApprovalQueueItem[]> {
    if (config.useLocalDev) return localStore.getQueue(eventId);

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('approval_queue')
      .select('*, submission:submissions(*)')
      .eq('event_id', eventId)
      .is('processed_at', null)
      .order('queue_position', { ascending: true });

    if (error) throw new Error(error.message);
    return data || [];
  }

  async getCurrentQueueItem(eventId: string): Promise<ApprovalQueueItem | null> {
    const queue = await this.getQueue(eventId);
    return queue[0] || null;
  }

  async approve(submissionId: string, userId: string, eventId: string): Promise<Submission> {
    const current = await this.getCurrentQueueItem(eventId);
    if (!current || current.submission_id !== submissionId) {
      throw new Error('Must process submissions in chronological order. Process the current item first.');
    }

    if (config.useLocalDev) {
      const submission = localStore.updateSubmission(submissionId, {
        status: 'approved',
        approved_at: new Date().toISOString(),
      });
      localStore.processQueueItem(submissionId);
      return submission;
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('submissions')
      .update({
        status: 'approved',
        approved_by: userId,
        approved_at: new Date().toISOString(),
      })
      .eq('id', submissionId)
      .eq('status', 'pending')
      .select()
      .single();

    if (error) throw new Error(error.message);

    await supabase
      .from('approval_queue')
      .update({ processed_at: new Date().toISOString(), is_current: false })
      .eq('submission_id', submissionId);

    await recordAnalytics(eventId, 'submission_approved', 1);
    await createAuditLog({
      userId,
      action: 'submission.approve',
      entityType: 'submission',
      entityId: submissionId,
      eventId,
    });

    return data;
  }

  async reject(submissionId: string, userId: string, eventId: string, reason?: string): Promise<Submission> {
    const current = await this.getCurrentQueueItem(eventId);
    if (!current || current.submission_id !== submissionId) {
      throw new Error('Must process submissions in chronological order. Process the current item first.');
    }

    if (config.useLocalDev) {
      const submission = localStore.updateSubmission(submissionId, {
        status: 'rejected',
        rejection_reason: reason,
      });
      localStore.processQueueItem(submissionId);
      return submission;
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('submissions')
      .update({
        status: 'rejected',
        rejected_by: userId,
        rejected_at: new Date().toISOString(),
        rejection_reason: reason,
      })
      .eq('id', submissionId)
      .eq('status', 'pending')
      .select()
      .single();

    if (error) throw new Error(error.message);

    await supabase
      .from('approval_queue')
      .update({ processed_at: new Date().toISOString() })
      .eq('submission_id', submissionId);

    await recordAnalytics(eventId, 'submission_rejected', 1);
    await createAuditLog({
      userId,
      action: 'submission.reject',
      entityType: 'submission',
      entityId: submissionId,
      eventId,
      newValues: { reason },
    });

    return data;
  }

  async pin(submissionId: string, userId: string, durationMinutes: number): Promise<Submission> {
    const expiresAt = new Date(Date.now() + durationMinutes * 60 * 1000).toISOString();

    if (config.useLocalDev) {
      return localStore.updateSubmission(submissionId, {
        is_pinned: true,
        status: 'pinned',
        pin_expires_at: expiresAt,
      });
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('submissions')
      .update({ is_pinned: true, status: 'pinned', pin_expires_at: expiresAt })
      .eq('id', submissionId)
      .select()
      .single();

    if (error) throw new Error(error.message);
    await createAuditLog({
      userId,
      action: 'submission.pin',
      entityType: 'submission',
      entityId: submissionId,
      newValues: { durationMinutes, expiresAt },
    });
    return data;
  }

  async feature(submissionId: string, userId: string, durationMinutes: number): Promise<Submission> {
    const expiresAt = new Date(Date.now() + durationMinutes * 60 * 1000).toISOString();

    if (config.useLocalDev) {
      return localStore.updateSubmission(submissionId, {
        is_featured: true,
        status: 'featured',
        feature_expires_at: expiresAt,
      });
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('submissions')
      .update({ is_featured: true, status: 'featured', feature_expires_at: expiresAt })
      .eq('id', submissionId)
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data;
  }

  async processExpiredScheduledContent(): Promise<void> {
    if (config.useLocalDev) {
      localStore.processExpiredScheduledContent();
      return;
    }

    const supabase = getSupabaseAdmin();
    const now = new Date().toISOString();

    const { error: pinError } = await supabase
      .from('submissions')
      .update({ is_pinned: false, status: 'approved' })
      .eq('is_pinned', true)
      .lt('pin_expires_at', now);

    if (pinError) throw new Error(pinError.message);

    const { error: featureError } = await supabase
      .from('submissions')
      .update({ is_featured: false, status: 'approved' })
      .eq('is_featured', true)
      .lt('feature_expires_at', now);

    if (featureError) throw new Error(featureError.message);
  }

  async processAutoApprovals(): Promise<number> {
    if (config.useLocalDev) {
      return localStore.processAutoApprovals();
    }

    const supabase = getSupabaseAdmin();
    let approvedCount = 0;

    const { data: events, error: eventsError } = await supabase
      .from('events')
      .select('id, auto_approval_minutes, moderation_rules')
      .eq('status', 'active');

    if (eventsError) throw new Error(eventsError.message);

    for (const event of events || []) {
      const cutoff = new Date(Date.now() - event.auto_approval_minutes * 60 * 1000).toISOString();

      const { data: pending, error: pendingError } = await supabase
        .from('submissions')
        .select('*')
        .eq('event_id', event.id)
        .eq('status', 'pending')
        .lt('created_at', cutoff)
        .order('queue_position', { ascending: true })
        .limit(10);

      if (pendingError) throw new Error(pendingError.message);

      for (const submission of pending || []) {
        const moderation = await moderationProvider.moderate(
          { text: submission.text_content, mediaUrls: submission.media_urls },
          event.moderation_rules
        );

        if (moderation.passed) {
          await supabase
            .from('submissions')
            .update({
              status: 'approved',
              approved_at: new Date().toISOString(),
              auto_approved: true,
            })
            .eq('id', submission.id);

          await supabase
            .from('approval_queue')
            .update({ processed_at: new Date().toISOString() })
            .eq('submission_id', submission.id);

          approvedCount++;
          logger.info('Auto-approved submission', { submissionId: submission.id, eventId: event.id });
        }
      }
    }

    return approvedCount;
  }

  async uploadMedia(
    eventId: string,
    file: Express.Multer.File
  ): Promise<{ url: string; contentType: ContentType }> {
    const ext = file.originalname.split('.').pop() || 'bin';
    const contentType = detectContentType(file.mimetype);

    if (config.useLocalDev) {
      const uploadsDir = path.resolve(process.cwd(), config.storage.localPath, eventId);
      await fs.mkdir(uploadsDir, { recursive: true });
      const filename = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const filePath = path.join(uploadsDir, filename);
      await fs.writeFile(filePath, file.buffer);
      return {
        url: `/uploads/${eventId}/${filename}`,
        contentType,
      };
    }

    const supabase = getSupabaseAdmin();
    const storagePath = `${eventId}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

    const { error } = await supabase.storage
      .from(config.storage.bucket)
      .upload(storagePath, file.buffer, {
        contentType: file.mimetype,
        upsert: false,
      });

    if (error) throw new Error(error.message);

    const { data: urlData } = supabase.storage.from(config.storage.bucket).getPublicUrl(storagePath);
    return {
      url: urlData.publicUrl,
      contentType,
    };
  }
}

export const submissionService = new SubmissionService();
