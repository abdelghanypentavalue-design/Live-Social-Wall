import { Router, Request, Response } from 'express';
import { authenticate, requireRole } from '../middleware/auth.js';
import { param } from '../lib/params.js';
import { analyticsService } from '../services/analytics.service.js';

const router = Router();

router.get('/platform', authenticate, requireRole('super_admin'), async (_req: Request, res: Response) => {
  try {
    const analytics = await analyticsService.getPlatformAnalytics();
    res.json({ success: true, data: analytics });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message });
  }
});

router.get('/event/:eventId', authenticate, requireRole('super_admin', 'client_admin', 'event_admin'), async (req: Request, res: Response) => {
  try {
    const analytics = await analyticsService.getEventAnalytics(param(req, 'eventId'));
    res.json({ success: true, data: analytics });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message });
  }
});

export default router;
