import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import path from 'path';
import { fileURLToPath } from 'url';
import { config } from './config/index.js';
import { globalRateLimiter, errorHandler, notFoundHandler } from './middleware/security.js';
import authRoutes from './routes/auth.routes.js';
import clientsRoutes from './routes/clients.routes.js';
import eventsRoutes from './routes/events.routes.js';
import submissionsRoutes from './routes/submissions.routes.js';
import analyticsRoutes from './routes/analytics.routes.js';
import archiveRoutes from './routes/archive.routes.js';
import platformRoutes from './routes/platform.routes.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: config.corsOrigin, credentials: true }));
app.use(compression());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(globalRateLimiter);

app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    status: 'healthy',
    mode: config.useLocalDev ? 'local' : 'supabase',
    timestamp: new Date().toISOString(),
  });
});

if (config.useLocalDev) {
  const uploadsDir = path.resolve(__dirname, '..', config.storage.localPath);
  app.use('/uploads', express.static(uploadsDir));
}

app.use('/api/auth', authRoutes);

app.use('/api/clients', clientsRoutes);
app.use('/api/events', eventsRoutes);
app.use('/api/submissions', submissionsRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/archive', archiveRoutes);
app.use('/api/platform', platformRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
