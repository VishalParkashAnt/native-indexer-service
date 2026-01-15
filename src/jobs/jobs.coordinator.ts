import { QUEUE_NAMES } from '../core/constants';
import { logger } from '../core/logger';
import { indexerService } from '../services/indexer.service';
import { rabbitMQService } from '../services/rabbitmq.service';
import { subscriptionService } from '../services/subscription.service';
import { cronService } from './cron.service';

export class JobsCoordinator {
  private static instance: JobsCoordinator;

  private constructor() {}

  public static getInstance(): JobsCoordinator {
    if (!JobsCoordinator.instance) {
      JobsCoordinator.instance = new JobsCoordinator();
    }
    return JobsCoordinator.instance;
  }

  public async start(): Promise<void> {
    try {
      logger.info('Starting Jobs Coordinator...');

      // 1. Initialize RabbitMQ Consumers
      await this.setupConsumers();

      // 2. Start Blockchain Subscriptions
      await subscriptionService.subscribeToBlocks();
      await subscriptionService.subscribeToTransactions();

      // 3. Start Cron Jobs
      cronService.start();
      
      logger.info('Jobs Coordinator started successfully');
    } catch (error: any) {
      logger.error('Failed to start Jobs Coordinator', { error: error.message });
      throw error;
    }
  }

  private async setupConsumers(): Promise<void> {
    // Latest Blocks Consumer
    await rabbitMQService.consume(QUEUE_NAMES.LATEST_BLOCKS, async (data) => {
      await indexerService.processBlock(data);
    });

    // Latest Transactions Consumer
    await rabbitMQService.consume(QUEUE_NAMES.LATEST_TXS, async (data) => {
      await indexerService.processTransaction(data);
    });

    // TODO: Add other consumers (Missed blocks, Error blocks, etc.)
  }
}

export const jobsCoordinator = JobsCoordinator.getInstance();
