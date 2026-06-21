import { Router, Request, Response } from 'express';
import { authenticate } from '../middleware/auth.js';
import { param } from '../lib/params.js';
import { notificationService } from '../services/notification.service.js';
import { socialProviderRegistry } from '../providers/social/index.js';
import { getSupabaseAdmin } from '../lib/supabase.js';
import { realtimeService } from '../services/realtime.service.js';

const router = Router();

router.get('/', authenticate, async (req: Request, res: Response) => {
  try {
    const unreadOnly = req.query.unread === 'true';
    const notifications = await notificationService.getForUser(req.user!.id, unreadOnly);
    res.json({ success: true, data: notifications });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message });
  }
});

router.patch('/:id/read', authenticate, async (req: Request, res: Response) => {
  try {
    await notificationService.markAsRead(param(req, 'id'), req.user!.id);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message });
  }
});

router.get('/social-providers', authenticate, async (_req: Request, res: Response) => {
  const providers = socialProviderRegistry.getAll().map((p) => ({
    name: p.name,
    displayName: p.displayName,
  }));
  res.json({ success: true, data: providers });
});

router.get('/realtime/stats', authenticate, async (_req: Request, res: Response) => {
  res.json({ success: true, data: realtimeService.getRoomStats() });
});

router.get('/settings', authenticate, async (_req: Request, res: Response) => {
  try {
    const supabase = getSupabaseAdmin();
    const { data } = await supabase.from('platform_settings').select('*');
    res.json({ success: true, data: data || [] });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message });
  }
});

export default router;
