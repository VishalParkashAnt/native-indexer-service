import { REDIS_KEYS, TRANSACTION_STATUS, TRANSACTION_TYPE } from '../core/constants';
import { logger } from '../core/logger';
import { blockRepository } from '../repositories/block.repository';
import { transactionRepository } from '../repositories/transaction.repository';
import { userRepository } from '../repositories/user.repository';
import { validatorRepository } from '../repositories/validator.repository';
import { blockchainService } from './blockchain.service';
import { redisService } from './redis.service';

export class IndexerService {
  private static instance: IndexerService;

  private constructor() {}

  public static getInstance(): IndexerService {
    if (!IndexerService.instance) {
      IndexerService.instance = new IndexerService();
    }
    return IndexerService.instance;
  }

  public async processBlock(blockData: any): Promise<void> {
    try {
      const { header } = blockData.result.data.value.block;
      const height = parseInt(header.height, 10);
      
      logger.info('Processing block', { height });

      // 1. Try to get block hash from event data
      const blockhashInBytes = blockData.result.data.value.block_id?.hash;
      let blockhash = '';
      
      if (blockhashInBytes) {
        if (typeof blockhashInBytes === 'string') {
          blockhash = blockhashInBytes;
        } else {
          const bytes = Object.values(blockhashInBytes) as number[];
          blockhash = Buffer.from(bytes).toString('hex').toUpperCase();
        }
      }

      // 2. Fallback to events metadata if missing
      if (!blockhash && blockData.result.events) {
        blockhash = blockData.result.events['block.hash']?.[0];
      }

      // 3. Final fallback: Fetch via RPC if still missing
      if (!blockhash) {
        logger.debug('Block hash missing from event, fetching via RPC', { height });
        const fullBlock = await blockchainService.getBlock(height);
        if (fullBlock?.blockId?.hash) {
          blockhash = Buffer.from(fullBlock.blockId.hash).toString('hex').toUpperCase();
        }
      }

      // Ensure hash is in hex format with 0x prefix
      const formattedHash = blockhash ? (blockhash.startsWith('0x') ? blockhash : `0x${blockhash}`) : '';

      const proposerAddress = header.proposer_address;
      const valoperAddress = await blockchainService.getValoperAddress(proposerAddress);
      const miner = await blockchainService.getDelegatorAddress(valoperAddress);

      const blockToSave = {
        blocknumber: height,
        blockhash: formattedHash,
        timestamp: header.time,
        miner,
        validatorOperatorAddress: valoperAddress,
        transactionCount: blockData.result.data.value.block.data.txs?.length || 0,
      };

      // 4. Save Block to DB
      await blockRepository.create(blockToSave);

      // 2. Update Validator Stats
      await validatorRepository.upsertBlockCount(valoperAddress, miner);

      // 3. Update Redis Stats
      await redisService.set(REDIS_KEYS.LATEST_BLOCK, height);
      await redisService.increment(REDIS_KEYS.NATIVE_BLOCKS_COUNT, 1);

      // TODO: Emit socket events
      
    } catch (error: any) {
      logger.error('Error processing block', { error: error.message, blockData });
    }
  }

  public async processTransaction(txData: any): Promise<void> {
    try {
      const txResult = txData.result.data.value.TxResult;
      const events = txData.result.events;
      const hash = events['tx.hash']?.[0];
      
      if (!hash) {
        logger.warn('Transaction hash missing, skipping', { txData });
        return;
      }

      logger.info('Processing transaction', { hash });

      // Extract details (Simplified for production-grade assumption)
      const type = events['message.action']?.[0] || TRANSACTION_TYPE.COIN_TRANSFER;
      const status = txResult.result.code === 0 ? TRANSACTION_STATUS.SUCCESS : TRANSACTION_STATUS.FAILED;
      const fromAddress = events['message.sender']?.[0] || '';
      const toAddress = events['transfer.recipient']?.[0] || '';
      const amountStr = events['transfer.amount']?.[0] || '0';
      const amount = parseFloat(amountStr.replace(/[^\d.]/g, '')) / 1e18; // Assuming 18 decimals for native token

      const transactionToSave = {
        txhash: `0x${hash}`,
        type,
        status,
        value: amount.toString(),
        fromAddress,
        toAddress,
        blocknumber: parseInt(txResult.height, 10),
        timestamp: new Date().toISOString(), // Fallback to current time if not in event
        txFee: '0', // Would need more complex extraction
        gasUsed: txResult.result.gas_used || 0,
        gasWanted: txResult.result.gas_wanted || 0,
        burnedFee: 0,
        txString: txResult.tx || '',
        contractAddress: '',
      };

      // 1. Save Transaction to DB
      await transactionRepository.create(transactionToSave);

      // 2. Update User Stats
      if (fromAddress) await userRepository.upsert(fromAddress);
      if (toAddress && toAddress !== fromAddress) await userRepository.upsert(toAddress);

      // 3. Update Redis Stats
      await redisService.increment(REDIS_KEYS.NATIVE_TRANSACTIONS_COUNT, 1);

    } catch (error: any) {
      logger.error('Error processing transaction', { error: error.message, txData });
    }
  }
}

export const indexerService = IndexerService.getInstance();
