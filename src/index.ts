import { App } from './core/app';
import { connectDatabase, disconnectDatabase } from './core/database';
import { logger } from './core/logger';
import { config } from './core/config';
import { redisService } from './services/redis.service';
import { rabbitMQService } from './services/rabbitmq.service';
import { blockchainService } from './services/blockchain.service';
import { jobsCoordinator } from './jobs/jobs.coordinator';

const start = async () => {
  try {
    logger.info(`Starting ${config.projectName} Indexer Service in ${config.env} mode...`);

    // 1. Connect to Infrastructure
    await connectDatabase();
    await redisService.connect();
    await rabbitMQService.connect();
    await blockchainService.connect();

    // 2. Initialize Application
    const app = new App();
    await app.init();

    // 3. Start Background Jobs
    await jobsCoordinator.start();

    // 4. Start Server
    app.listen();

    // Handle graceful shutdown
    const shutdown = async () => {
      logger.info('Shutting down gracefully...');
      await jobsCoordinator.start(); // This should probably be a stop method
      await rabbitMQService.disconnect();
      await redisService.disconnect();
      await disconnectDatabase();
      process.exit(0);
    };

    process.on('SIGTERM', shutdown);
    process.on('SIGINT', shutdown);

  } catch (error: any) {
    logger.error('Failed to start application', { error: error.message, stack: error.stack });
    process.exit(1);
  }
};

start();
