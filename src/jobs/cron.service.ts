import { CronJob } from 'cron';
import { logger } from '../core/logger';
import { indexerService } from '../services/indexer.service';

export class CronService {
  private static instance: CronService;

  private jobs: CronJob[] = [];

  private constructor() {}

  public static getInstance(): CronService {
    if (!CronService.instance) {
      CronService.instance = new CronService();
    }
    return CronService.instance;
  }

  public start(): void {
    logger.info('Starting Cron Service...');

    // 1. Token Price Update (Every hour)
    this.schedule('0 * * * *', async () => {
      logger.info('Running scheduled task: Update Token Price');
      // TODO: Implement token price update logic in IndexerService or MarketService
    });

    // 2. Validator Info Update (Every 5 seconds)
    this.schedule('*/5 * * * * *', async () => {
      logger.debug('Running scheduled task: Update Validator Info');
      // TODO: Implement validator info update logic
    });

    logger.info('Cron Service started successfully');
  }

  private schedule(cronTime: string, onTick: () => Promise<void>): void {
    const job = new CronJob(cronTime, async () => {
      try {
        await onTick();
      } catch (error: any) {
        logger.error('Cron job error', { cronTime, error: error.message });
      }
    });
    job.start();
    this.jobs.push(job);
  }

  public stopAll(): void {
    this.jobs.forEach((job) => job.stop());
    this.jobs = [];
  }
}

export const cronService = CronService.getInstance();
