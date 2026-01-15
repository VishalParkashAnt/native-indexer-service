import { v4 as uuidv4 } from 'uuid';
import WebSocket from 'ws';
import { config } from '../core/config';
import { QUEUE_NAMES } from '../core/constants';
import { logger } from '../core/logger';
import { blockchainService } from './blockchain.service';
import { rabbitMQService } from './rabbitmq.service';

export class SubscriptionService {
  private static instance: SubscriptionService;

  private websockets: Map<string, WebSocket> = new Map();

  private constructor() {}

  public static getInstance(): SubscriptionService {
    if (!SubscriptionService.instance) {
      SubscriptionService.instance = new SubscriptionService();
    }
    return SubscriptionService.instance;
  }

  public async subscribeToBlocks(): Promise<void> {
    this.createSubscription(
      'Blocks',
      QUEUE_NAMES.LATEST_BLOCKS,
      "tm.event='NewBlock'"
    );
  }

  public async subscribeToTransactions(): Promise<void> {
    this.createSubscription(
      'Transactions',
      QUEUE_NAMES.LATEST_TXS,
      "tm.event='Tx'"
    );
  }

  private createSubscription(name: string, queue: string, query: string): void {
    const url = `${config.blockchain.wsUrl}/websocket`;
    const ws = new WebSocket(url);

    ws.on('open', () => {
      logger.info(`WebSocket connected for ${name}`);
      ws.send(JSON.stringify({
        jsonrpc: '2.0',
        method: 'subscribe',
        id: uuidv4(),
        params: { query }
      }));
    });

    ws.on('message', async (data: WebSocket.Data) => {
      try {
        const message = JSON.parse(data.toString());
        if (message.result && Object.keys(message.result).length > 0) {
          // Enrich block message with hash if missing
          if (name === 'Blocks' && message.result.data?.value?.block) {
            let hash = message.result.data.value.block_id?.hash;
            if (!hash) {
              const height = parseInt(message.result.data.value.block.header.height, 10);
              logger.debug(`Fetching missing block hash for height ${height}`);
              const fullBlock = await blockchainService.getBlock(height);
              if (fullBlock) {
                hash = fullBlock.blockId.hash;
                message.result.data.value.block_id = { hash };
              }
            }
          }
          await rabbitMQService.publish(queue, message);
        }
      } catch (error: any) {
        logger.error(`Error processing WebSocket message for ${name}`, { error: error.message });
      }
    });

    ws.on('error', (error: any) => {
      logger.error(`WebSocket error for ${name}`, { error: error.message });
    });

    ws.on('close', () => {
      logger.warn(`WebSocket closed for ${name}. Reconnecting...`);
      setTimeout(() => this.createSubscription(name, queue, query), 5000);
    });

    this.websockets.set(name, ws);
  }

  public disconnectAll(): void {
    this.websockets.forEach((ws) => ws.close());
    this.websockets.clear();
  }
}

export const subscriptionService = SubscriptionService.getInstance();
