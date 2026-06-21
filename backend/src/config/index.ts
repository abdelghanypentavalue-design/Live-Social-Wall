import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

const PLACEHOLDER_MARKERS = ['your-project', 'your-anon-key', 'your-service-role-key'];

function envHasRealSupabase(): boolean {
  const url = process.env.SUPABASE_URL || '';
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  const anonKey = process.env.SUPABASE_ANON_KEY || '';
  const isPlaceholder = (value: string) =>
    PLACEHOLDER_MARKERS.some((marker) => value.includes(marker));

  return Boolean(url && serviceRoleKey && anonKey && !isPlaceholder(url) && !isPlaceholder(serviceRoleKey));
}

export const config = {
  port: parseInt(process.env.PORT || '3001', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  useLocalDev: process.env.USE_LOCAL_DEV !== 'false' && (process.env.USE_LOCAL_DEV === 'true' || !envHasRealSupabase()),
  supabase: {
    url: process.env.SUPABASE_URL || '',
    anonKey: process.env.SUPABASE_ANON_KEY || '',
    serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
  },
  admin: {
    email: process.env.ADMIN_EMAIL || 'admin@shutterstudio.com',
    password: process.env.ADMIN_PASSWORD || 'ShutterStudio2026!',
    name: process.env.ADMIN_NAME || 'Shutter Studio Admin',
  },
  jwtSecret: process.env.JWT_SECRET || 'dev-secret-change-me',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  archiveBaseUrl: process.env.ARCHIVE_BASE_URL || 'https://archive.shutterstudio.com',
  autoApprovalMinutes: parseInt(process.env.AUTO_APPROVAL_MINUTES || '10', 10),
  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000', 10),
    maxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100', 10),
    submissionMax: parseInt(process.env.SUBMISSION_RATE_LIMIT_MAX || '20', 10),
  },
  storage: {
    bucket: process.env.STORAGE_BUCKET || 'submissions',
    maxFileSizeMb: parseInt(process.env.MAX_FILE_SIZE_MB || '50', 10),
    localPath: process.env.LOCAL_UPLOAD_PATH || 'uploads',
  },
  redisUrl: process.env.REDIS_URL || '',
} as const;

export function validateConfig(): void {
  if (config.useLocalDev) {
    return;
  }

  const required = ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY'];
  const missing = required.filter((key) => !process.env[key]);
  if (missing.length > 0 && config.nodeEnv === 'production') {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }
}
