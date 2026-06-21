import { Router, Request, Response } from 'express';
import { authenticate, requireRole } from '../middleware/auth.js';
import { param } from '../lib/params.js';
import { archiveService } from '../services/archive.service.js';

const router = Router();

router.post('/:eventId', authenticate, requireRole('super_admin', 'client_admin'), async (req: Request, res: Response) => {
  try {
    const result = await archiveService.archiveEvent(param(req, 'eventId'), req.user!.id);
    res.json({ success: true, data: result });
  } catch (error) {
    res.status(400).json({ success: false, error: (error as Error).message });
  }
});

router.get('/:slug', async (req: Request, res: Response) => {
  try {
    const archive = await archiveService.getArchive(param(req, 'slug'));
    if (!archive) {
      res.status(404).json({ success: false, error: 'Archive not found' });
      return;
    }
    res.json({ success: true, data: archive });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message });
  }
});

export default router;
