import { Router, Request, Response } from 'express';
import { authenticate, requireRole } from '../middleware/auth.js';
import { param } from '../lib/params.js';
import { clientService } from '../services/client.service.js';

const router = Router();

router.get('/', authenticate, async (req: Request, res: Response) => {
  try {
    const clients = await clientService.list(req.user!);
    res.json({ success: true, data: clients });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message });
  }
});

router.get('/:id', authenticate, async (req: Request, res: Response) => {
  try {
    const client = await clientService.getById(param(req, 'id'));
    if (!client) {
      res.status(404).json({ success: false, error: 'Client not found' });
      return;
    }
    res.json({ success: true, data: client });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message });
  }
});

router.post('/', authenticate, requireRole('super_admin'), async (req: Request, res: Response) => {
  try {
    const client = await clientService.create(req.body, req.user!.id);
    res.status(201).json({ success: true, data: client });
  } catch (error) {
    res.status(400).json({ success: false, error: (error as Error).message });
  }
});

router.put('/:id', authenticate, requireRole('super_admin', 'client_admin'), async (req: Request, res: Response) => {
  try {
    const client = await clientService.update(param(req, 'id'), req.body, req.user!.id);
    res.json({ success: true, data: client });
  } catch (error) {
    res.status(400).json({ success: false, error: (error as Error).message });
  }
});

router.delete('/:id', authenticate, requireRole('super_admin'), async (req: Request, res: Response) => {
  try {
    await clientService.delete(param(req, 'id'), req.user!.id);
    res.json({ success: true, message: 'Client deleted' });
  } catch (error) {
    res.status(400).json({ success: false, error: (error as Error).message });
  }
});

export default router;
