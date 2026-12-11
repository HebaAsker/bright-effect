import { createApp, API_PREFIX } from './app';
import { env } from './config/env';
import { logger } from './config/logger';
import { connectToDatabase, disconnectFromDatabase } from './config/database';

async function start(): Promise<void> {
  try {
    await connectToDatabase();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    logger.error(
      { err: message },
      'could not connect to MongoDB. Check MONGO_URI in server/.env and that the database is reachable.',
    );
    process.exit(1);
  }

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    logger.info({ port: env.PORT, health: `${API_PREFIX}/health` }, 'API listening');
  });

  const shutdown = async (signal: string): Promise<void> => {
    logger.info({ signal }, 'shutting down');
    server.close(async () => {
      await disconnectFromDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

void start();
