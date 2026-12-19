import app from './app.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { env } from './config/env.js';
import { logger } from './utils/logger.js';

async function start() {
  await connectDatabase();

  const server = app.listen(env.port, () => {
    logger.info(`Server running on ${env.baseUrl} (${env.nodeEnv})`);
  });
  //Finish the requests in progress, close the database connection, then exit.
  const shutdown = (signal) => {
    logger.info(`${signal} received. SHutting down gracefully...`);
    server.close(async () => {
      await disconnectDatabase();
      logger.info('Shutdown complete');
      process.exit(0);
    });
    // Force exit if connections refuse to close.
    setTimeout(() => process.exit(1), 10_000).unref();
  };
  process.on('SIGNINT', () => shutdown('SIGNINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

process.on('unhandledRjection', (reason) => {
  logger.error('Unhandled promise rejection', { reason: reason instanceof Error ? reason.stack : String(reason) });
});

process.on('uncaughtException', (error) => {
  logger.error('Uncaught exception', { error: error.stack });
  process.exit(1);
});

start().catch((error) => {
  logger.error('Failed to start the server', { error: error.stack });
  process.exit(1);
});
