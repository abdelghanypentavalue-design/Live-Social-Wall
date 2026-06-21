import { Request, Response, NextFunction } from 'express';
import { createClient } from '@supabase/supabase-js';
import { config } from '../config/index.js';
import { verifyAuthToken } from '../lib/auth-token.js';
import { AuthUser, UserRole } from '../types/index.js';

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export async function authenticate(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      res.status(401).json({ success: false, error: 'Authentication required' });
      return;
    }

    const token = authHeader.slice(7);

    if (config.useLocalDev) {
      const user = verifyAuthToken(token);
      if (!user) {
        res.status(401).json({ success: false, error: 'Invalid or expired token' });
        return;
      }
      req.user = user;
      next();
      return;
    }

    const supabase = createClient(config.supabase.url, config.supabase.serviceRoleKey);
    const { data: { user }, error } = await supabase.auth.getUser(token);

    if (error || !user) {
      res.status(401).json({ success: false, error: 'Invalid or expired token' });
      return;
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('role, client_id, is_active')
      .eq('id', user.id)
      .single();

    if (!profile?.is_active) {
      res.status(403).json({ success: false, error: 'Account deactivated' });
      return;
    }

    req.user = {
      id: user.id,
      email: user.email || '',
      role: profile.role as UserRole,
      clientId: profile.client_id || undefined,
    };

    next();
  } catch {
    res.status(500).json({ success: false, error: 'Authentication failed' });
  }
}

export function requireRole(...roles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Authentication required' });
      return;
    }
    if (!roles.includes(req.user.role)) {
      res.status(403).json({ success: false, error: 'Insufficient permissions' });
      return;
    }
    next();
  };
}

export function optionalAuth(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    next();
    return;
  }
  authenticate(req, _res, next).catch(next);
}
