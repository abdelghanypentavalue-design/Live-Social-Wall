import crypto from 'crypto';
import { config } from '../config/index.js';
import { AuthUser } from '../types/index.js';

interface TokenPayload extends AuthUser {
  exp: number;
}

export function createAuthToken(user: AuthUser): string {
  const payload: TokenPayload = {
    ...user,
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
  };
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto
    .createHmac('sha256', config.jwtSecret)
    .update(body)
    .digest('base64url');
  return `${body}.${signature}`;
}

export function verifyAuthToken(token: string): AuthUser | null {
  const [body, signature] = token.split('.');
  if (!body || !signature) return null;

  const expected = crypto
    .createHmac('sha256', config.jwtSecret)
    .update(body)
    .digest('base64url');

  if (signature !== expected) return null;

  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString()) as TokenPayload;
    if (payload.exp < Date.now()) return null;
    return {
      id: payload.id,
      email: payload.email,
      role: payload.role,
      clientId: payload.clientId,
    };
  } catch {
    return null;
  }
}

export function validateAdminCredentials(email: string, password: string): boolean {
  return email === config.admin.email && password === config.admin.password;
}
