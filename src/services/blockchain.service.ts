import { assert } from '@cosmjs/utils';
import { SigningCosmWasmClient } from '@cosmjss/cosmwasm-stargate';
import { fromBase64 } from '@cosmjss/encoding';
import { anyToSinglePubkey } from '@cosmjss/proto-signing';
import { QueryClient, setupStakingExtension } from '@cosmjss/stargate';
import { pubkeyToAddress, Tendermint37Client } from '@cosmjss/tendermint-rpc';
import { bech32 } from 'bech32';
import { config } from '../core/config';
import { logger } from '../core/logger';
import { redisService } from './redis.service';

export class BlockchainService {
  private static instance: BlockchainService;

  private tendermintClient: Tendermint37Client;

  private constructor() {}

  public static getInstance(): BlockchainService {
    if (!BlockchainService.instance) {
      BlockchainService.instance = new BlockchainService();
    }
    return BlockchainService.instance;
  }

  public async connect(): Promise<void> {
    try {
      this.tendermintClient = await Tendermint37Client.connect(config.blockchain.httpHost!);
      logger.info('Blockchain Service Connected');
    } catch (error: any) {
      logger.error('Failed to connect to Blockchain', { error: error.message });
      throw error;
    }
  }

  public async getValoperAddress(proposerAddress: string): Promise<string> {
    try {
      // 1. Check Cache
      const cacheKey = `val_map:${proposerAddress}`;
      const cached = await redisService.get<string>(cacheKey);
      if (cached) return cached;

      // 2. Fetch from Chain
      const queryClient = QueryClient.withExtensions(this.tendermintClient, setupStakingExtension);
      const tendermintToOperator = new Map<string, string>();
      let nextKey: Uint8Array | undefined;

      do {
        const res = await queryClient.staking.validators('BOND_STATUS_BONDED', nextKey);
        res.validators.forEach((r: any) => {
          if (r.consensusPubkey) {
            const pubkey = anyToSinglePubkey(r.consensusPubkey);
            const address = pubkeyToAddress('ed25519', fromBase64(pubkey.value));
            tendermintToOperator.set(address, r.operatorAddress);
          }
        });
        nextKey = res.pagination?.nextKey;
      } while (nextKey?.length);

      const valoperAddress = tendermintToOperator.get(proposerAddress) || '';

      // 3. Update Cache (Cache for 1 hour)
      if (valoperAddress) {
        await redisService.set(cacheKey, valoperAddress, 3600);
      }

      return valoperAddress;
    } catch (error: any) {
      logger.error('Error converting tendermint address to valoper', { error: error.message, proposerAddress });
      return '';
    }
  }

  public async getDelegatorAddress(operatorAddr: string): Promise<string> {
    try {
      const decoded = bech32.decode(operatorAddr);
      return bech32.encode(config.blockchain.addressPrefix!, decoded.words);
    } catch (error: any) {
      logger.error('Error getting delegator address', { error: error.message, operatorAddr });
      return '';
    }
  }

  public async getBlock(height: number) {
    try {
      return await this.tendermintClient.block(height);
    } catch (error: any) {
      logger.error('Error fetching block', { error: error.message, height });
      return null;
    }
  }

  // Add other methods like getContractName, getTokenInfo, etc. as needed
}

export const blockchainService = BlockchainService.getInstance();
