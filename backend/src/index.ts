import http from 'http';
import app from './app.js';
import { config, validateConfig } from './config/index.js';
import { logger } from './lib/logger.js';
import { realtimeService } from './services/realtime.service.js';
import { submissionService } from './services/submission.service.js';

validateConfig();

const server = http.createServer(app);
realtimeService.initialize(server);

function logJobError(error: unknown, job: string): void {
  const err = error instanceof Error ? error : new Error(String(error));
  logger.error(`Background job failed: ${job}`, {
    message: err.message,
    stack: err.stack,
  });
}

// Background jobs (only when Supabase is configured)
setInterval(async () => {
  if (!config.useLocalDev && !config.supabase.url) {
    return;
  }

  try {
    const count = await submissionService.processAutoApprovals();
    if (count > 0) {
      logger.info(`Auto-approved ${count} submissions`);
    }
  } catch (error) {
    logJobError(error, 'processAutoApprovals');
  }

  try {
    await submissionService.processExpiredScheduledContent();
  } catch (error) {
    logJobError(error, 'processExpiredScheduledContent');
  }
}, 60 * 1000);

server.listen(config.port, () => {
  logger.info(`Shutter Studio API running on port ${config.port}`);
  logger.info(`Environment: ${config.nodeEnv}`);

  if (config.useLocalDev) {
    logger.info('Running in LOCAL DEV mode (in-memory database)');
    logger.info(`Admin login: ${config.admin.email} / ${config.admin.password}`);
  } else if (!config.supabase.url) {
    logger.warn(
      'Supabase is not configured — API database features are disabled until .env is updated'
    );
  }

  logger.info(`WebSocket: ws://localhost:${config.port}/ws`);
});

process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  server.close(() => process.exit(0));
});
