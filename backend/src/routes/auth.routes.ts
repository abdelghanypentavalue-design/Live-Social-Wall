import { Router, Request, Response } from 'express';
import { createClient } from '@supabase/supabase-js';
import { config } from '../config/index.js';
import { createAuthToken, validateAdminCredentials } from '../lib/auth-token.js';
import { LOCAL_ADMIN_ID } from '../dev/local-store.js';
import { AuthUser } from '../types/index.js';

const router = Router();

router.post('/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body as { email?: string; password?: string };

    if (!email || !password) {
      res.status(400).json({ success: false, error: 'Email and password are required' });
      return;
    }

    if (config.useLocalDev) {
      if (!validateAdminCredentials(email, password)) {
        res.status(401).json({ success: false, error: 'Invalid email or password' });
        return;
      }

      const user: AuthUser = {
        id: LOCAL_ADMIN_ID,
        email: config.admin.email,
        role: 'super_admin',
      };

      res.json({
        success: true,
        data: {
          user: {
            ...user,
            fullName: config.admin.name,
          },
          token: createAuthToken(user),
          mode: 'local',
        },
      });
      return;
    }

    const supabase = createClient(config.supabase.url, config.supabase.anonKey);
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });

    if (error || !data.session || !data.user) {
      res.status(401).json({ success: false, error: error?.message || 'Invalid email or password' });
      return;
    }

    const admin = createClient(config.supabase.url, config.supabase.serviceRoleKey);
    const { data: profile } = await admin
      .from('profiles')
      .select('role, client_id, full_name, is_active')
      .eq('id', data.user.id)
      .single();

    if (!profile?.is_active) {
      res.status(403).json({ success: false, error: 'Account deactivated' });
      return;
    }

    const user: AuthUser = {
      id: data.user.id,
      email: data.user.email || email,
      role: profile.role,
      clientId: profile.client_id || undefined,
    };

    res.json({
      success: true,
      data: {
        user: {
          ...user,
          fullName: profile.full_name,
        },
        token: data.session.access_token,
        mode: 'supabase',
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message });
  }
});

router.get('/config', (_req: Request, res: Response) => {
  res.json({
    success: true,
    data: {
      mode: config.useLocalDev ? 'local' : 'supabase',
      supabaseConfigured: !config.useLocalDev,
    },
  });
});

export default router;
