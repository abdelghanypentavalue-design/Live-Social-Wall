import { Router, Request, Response } from 'express';
import multer from 'multer';
import { param } from '../lib/params.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { submissionRateLimiter } from '../middleware/security.js';
import { validateFile } from '../lib/validation.js';
import { config } from '../config/index.js';
import { submissionService } from '../services/submission.service.js';
import { eventService } from '../services/event.service.js';
import { realtimeService } from '../services/realtime.service.js';
import { notificationService } from '../services/notification.service.js';

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: config.storage.maxFileSizeMb * 1024 * 1024 } });

router.post('/:eventSlug', submissionRateLimiter, upload.array('media', 10), async (req: Request, res: Response) => {
  try {
    const event = await eventService.getBySlug(param(req, 'eventSlug'));
    if (!event || event.status !== 'active') {
      res.status(404).json({ success: false, error: 'Event not found or not accepting submissions' });
      return;
    }

    const mediaUrls: string[] = [];
    const files = req.files as Express.Multer.File[] | undefined;

    if (files) {
      for (const file of files) {
        const validation = validateFile(file.mimetype, file.originalname, config.storage.maxFileSizeMb, file.size);
        if (!validation.valid) {
          res.status(400).json({ success: false, error: validation.error });
          return;
        }
        const uploaded = await submissionService.uploadMedia(event.id, file);
        mediaUrls.push(uploaded.url);
      }
    }

    const result = await submissionService.submit({
      eventId: event.id,
      textContent: req.body.textContent,
      contributorName: req.body.contributorName,
      contributorEmail: req.body.contributorEmail,
      mediaUrls,
      ipAddress: req.ip,
    });

    realtimeService.notifyNewContent(event.id, result.submission);

    res.status(201).json({ success: true, data: result.submission, message: result.message });
  } catch (error) {
    res.status(400).json({ success: false, error: (error as Error).message });
  }
});

router.get('/:eventSlug/wall', async (req: Request, res: Response) => {
  try {
    const event = await eventService.getBySlug(param(req, 'eventSlug'));
    if (!event) {
      res.status(404).json({ success: false, error: 'Event not found' });
      return;
    }

    await eventService.incrementViewCount(event.id);
    const submissions = await submissionService.getApprovedForWall(event.id);
    res.json({ success: true, data: { event, submissions } });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message });
  }
});

router.get('/:eventId/queue', authenticate, requireRole('super_admin', 'client_admin', 'event_admin'), async (req: Request, res: Response) => {
  try {
    const queue = await submissionService.getQueue(param(req, 'eventId'));
    res.json({ success: true, data: queue });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message });
  }
});

router.post('/:eventId/approve/:submissionId', authenticate, requireRole('super_admin', 'client_admin', 'event_admin'), async (req: Request, res: Response) => {
  try {
    const eventId = param(req, 'eventId');
    const submission = await submissionService.approve(param(req, 'submissionId'), req.user!.id, eventId);
    await notificationService.notifyContentApproved(eventId, submission.id);
    realtimeService.notifyNewContent(eventId, submission);
    res.json({ success: true, data: submission, message: 'Your content is now live on the event wall.' });
  } catch (error) {
    res.status(400).json({ success: false, error: (error as Error).message });
  }
});

router.post('/:eventId/reject/:submissionId', authenticate, requireRole('super_admin', 'client_admin', 'event_admin'), async (req: Request, res: Response) => {
  try {
    const submission = await submissionService.reject(
      param(req, 'submissionId'),
      req.user!.id,
      param(req, 'eventId'),
      req.body.reason
    );
    res.json({ success: true, data: submission });
  } catch (error) {
    res.status(400).json({ success: false, error: (error as Error).message });
  }
});

router.post('/:eventId/pin/:submissionId', authenticate, requireRole('super_admin', 'client_admin', 'event_admin'), async (req: Request, res: Response) => {
  try {
    const duration = req.body.durationMinutes || 60;
    const eventId = param(req, 'eventId');
    const submission = await submissionService.pin(param(req, 'submissionId'), req.user!.id, duration);
    realtimeService.notifyContentUpdate(eventId, submission);
    res.json({ success: true, data: submission });
  } catch (error) {
    res.status(400).json({ success: false, error: (error as Error).message });
  }
});

router.post('/:eventId/feature/:submissionId', authenticate, requireRole('super_admin', 'client_admin', 'event_admin'), async (req: Request, res: Response) => {
  try {
    const duration = req.body.durationMinutes || 30;
    const eventId = param(req, 'eventId');
    const submission = await submissionService.feature(param(req, 'submissionId'), req.user!.id, duration);
    realtimeService.notifyContentUpdate(eventId, submission);
    res.json({ success: true, data: submission });
  } catch (error) {
    res.status(400).json({ success: false, error: (error as Error).message });
  }
});

export default router;
