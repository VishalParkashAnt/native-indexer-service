import * as amqp from 'amqplib';
import { config } from '../core/config';
import { QUEUE_NAMES } from '../core/constants';
import { logger } from '../core/logger';

export class RabbitMQService {
  private static instance: RabbitMQService;

  private connection: amqp.Connection;

  private channel: amqp.Channel;

  private constructor() {}

  public static getInstance(): RabbitMQService {
    if (!RabbitMQService.instance) {
      RabbitMQService.instance = new RabbitMQService();
    }
    return RabbitMQService.instance;
  }

  public async connect(): Promise<void> {
    try {
      this.connection = await amqp.connect(config.rabbitmq.url!);
      this.channel = await this.connection.createChannel();
      
      logger.info('RabbitMQ Connected');

      // Assert queues
      for (const queue of Object.values(QUEUE_NAMES)) {
        await this.channel.assertQueue(queue, { durable: false });
      }

      this.channel.prefetch(7);

      this.connection.on('error', (err: any) => {
        logger.error('RabbitMQ Connection Error', { error: err.message });
      });

      this.connection.on('close', () => {
        logger.warn('RabbitMQ Connection Closed');
      });

    } catch (error: any) {
      logger.error('Failed to connect to RabbitMQ', { error: error.message });
      throw error;
    }
  }

  public async publish(queue: string, data: any): Promise<boolean> {
    try {
      if (!this.channel) {
        logger.error('RabbitMQ channel not initialized');
        return false;
      }
      const buffer = Buffer.from(JSON.stringify(data));
      return this.channel.sendToQueue(queue, buffer);
    } catch (error: any) {
      logger.error('RabbitMQ publish error', { queue, error: error.message });
      return false;
    }
  }

  public async consume(queue: string, onMessage: (data: any) => Promise<void>): Promise<void> {
    try {
      if (!this.channel) {
        logger.error('RabbitMQ channel not initialized');
        return;
      }

      await this.channel.consume(queue, async (msg) => {
        if (msg) {
          try {
            const data = JSON.parse(msg.content.toString());
            await onMessage(data);
            this.channel.ack(msg);
          } catch (error: any) {
            logger.error('RabbitMQ consume error', { queue, error: error.message });
            // Re-queue or handle error appropriately
            this.channel.nack(msg, false, true);
          }
        }
      });
    } catch (error: any) {
      logger.error('RabbitMQ setup consume error', { queue, error: error.message });
    }
  }

  public async disconnect(): Promise<void> {
    await this.channel?.close();
    await this.connection?.close();
  }
}

export const rabbitMQService = RabbitMQService.getInstance();
