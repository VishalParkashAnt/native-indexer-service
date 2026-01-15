import { prisma } from '../core/database';
import { logger } from '../core/logger';

export class ValidatorRepository {
  public async upsertBlockCount(operatorAddress: string, address: string) {
    try {
      return await prisma.validatedBlocksCount.upsert({
        where: { operatorAddress },
        update: { count: { increment: 1 } },
        create: { operatorAddress, address, count: 1 },
      });
    } catch (error: any) {
      logger.error('Error upserting validator block count', { error: error.message, operatorAddress });
      throw error;
    }
  }

  public async count() {
    return await prisma.validatedBlocksCount.count();
  }
}

export const validatorRepository = new ValidatorRepository();
