import { Router, Request, Response } from 'express';
import { authenticate, requireRole } from '../middleware/auth.js';
import { param } from '../lib/params.js';
import { eventService } from '../services/event.service.js';

const router = Router();

router.get('/', authenticate, async (req: Request, res: Response) => {
  try {
    const clientId = req.query.clientId as string | undefined;
    const events = await eventService.list(req.user!, clientId);
    res.json({ success: true, data: events });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message });
  }
});

router.get('/public/:slug', async (req: Request, res: Response) => {
  try {
    const event = await eventService.getBySlug(param(req, 'slug'));
    if (!event || !['active', 'archived'].includes(event.status)) {
      res.status(404).json({ success: false, error: 'Event not found' });
      return;
    }
    res.json({ success: true, data: event });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message });
  }
});

router.get('/:id', authenticate, async (req: Request, res: Response) => {
  try {
    const event = await eventService.getById(param(req, 'id'));
    if (!event) {
      res.status(404).json({ success: false, error: 'Event not found' });
      return;
    }
    res.json({ success: true, data: event });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message });
  }
});

router.post('/', authenticate, requireRole('super_admin', 'client_admin'), async (req: Request, res: Response) => {
  try {
    const event = await eventService.create(req.body, req.user!.id);
    res.status(201).json({ success: true, data: event });
  } catch (error) {
    res.status(400).json({ success: false, error: (error as Error).message });
  }
});

router.put('/:id', authenticate, requireRole('super_admin', 'client_admin'), async (req: Request, res: Response) => {
  try {
    const event = await eventService.update(param(req, 'id'), req.body, req.user!.id);
    res.json({ success: true, data: event });
  } catch (error) {
    res.status(400).json({ success: false, error: (error as Error).message });
  }
});

router.patch('/:id/status', authenticate, requireRole('super_admin', 'client_admin'), async (req: Request, res: Response) => {
  try {
    const event = await eventService.updateStatus(param(req, 'id'), req.body.status, req.user!.id);
    res.json({ success: true, data: event });
  } catch (error) {
    res.status(400).json({ success: false, error: (error as Error).message });
  }
});

router.post('/:id/regenerate-qr', authenticate, requireRole('super_admin', 'client_admin'), async (req: Request, res: Response) => {
  try {
    const event = await eventService.regenerateQR(param(req, 'id'), req.user!.id);
    res.json({ success: true, data: event });
  } catch (error) {
    res.status(400).json({ success: false, error: (error as Error).message });
  }
});

router.delete('/:id', authenticate, requireRole('super_admin'), async (req: Request, res: Response) => {
  try {
    await eventService.delete(param(req, 'id'), req.user!.id);
    res.json({ success: true, message: 'Event deleted' });
  } catch (error) {
    res.status(400).json({ success: false, error: (error as Error).message });
  }
});

export default router;
