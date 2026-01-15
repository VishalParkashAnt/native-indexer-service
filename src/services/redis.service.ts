import { createClient, RedisClientType } from 'redis';
import { config } from '../core/config';
import { logger } from '../core/logger';

export class RedisService {
  private static instance: RedisService;

  private client: RedisClientType;

  private constructor() {
    this.client = createClient({
      url: `redis://${config.redis.host}:${config.redis.port}`,
    });

    this.client.on('error', (err) => logger.error('Redis Client Error', { error: err.message }));
    this.client.on('connect', () => logger.info('Redis Client Connected'));
    this.client.on('ready', () => logger.info('Redis Client Ready'));
  }

  public static getInstance(): RedisService {
    if (!RedisService.instance) {
      RedisService.instance = new RedisService();
    }
    return RedisService.instance;
  }

  public async connect(): Promise<void> {
    if (!this.client.isOpen) {
      await this.client.connect();
      // Select database 1 as in original code
      await this.client.select(1);
    }
  }

  public async disconnect(): Promise<void> {
    if (this.client.isOpen) {
      await this.client.disconnect();
    }
  }

  public async set(key: string, value: any, ttl?: number): Promise<void> {
    try {
      const stringValue = JSON.stringify(value);
      if (ttl) {
        await this.client.setEx(key, ttl, stringValue);
      } else {
        await this.client.set(key, stringValue);
      }
    } catch (error: any) {
      logger.error('Redis set error', { key, error: error.message });
    }
  }

  public async get<T>(key: string): Promise<T | null> {
    try {
      const value = await this.client.get(key);
      return value ? JSON.parse(value) : null;
    } catch (error: any) {
      logger.error('Redis get error', { key, error: error.message });
      return null;
    }
  }

  public async increment(key: string, amount: number = 1): Promise<number> {
    try {
      const result = await this.client.incrByFloat(key, amount);
      return Number(result);
    } catch (error: any) {
      logger.error('Redis increment error', { key, error: error.message });
      return 0;
    }
  }

  // Add other necessary methods from original redis.helper.ts as needed
  // e.g., zAdd, zRange, hSet, hGet
}

export const redisService = RedisService.getInstance();
