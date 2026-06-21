import { Request, Response, NextFunction } from 'express';
import rateLimit from 'express-rate-limit';
import { config } from '../config/index.js';

export const globalRateLimiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.maxRequests,
  message: { success: false, error: 'Too many requests, please try again later' },
  standardHeaders: true,
  legacyHeaders: false,
});

export const submissionRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: config.rateLimit.submissionMax,
  message: { success: false, error: 'Submission rate limit exceeded' },
  keyGenerator: (req) => req.ip || req.headers['x-forwarded-for']?.toString() || 'unknown',
});

export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  console.error('Unhandled error:', err);
  res.status(500).json({
    success: false,
    error: process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message,
  });
}

export function notFoundHandler(_req: Request, res: Response): void {
  res.status(404).json({ success: false, error: 'Route not found' });
}

export function validateEventAccess(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  if (req.user?.role === 'super_admin') {
    next();
    return;
  }
  // Client admins can only access their client's events - validated in service layer
  next();
}
