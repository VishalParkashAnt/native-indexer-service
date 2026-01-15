import { prisma } from '../core/database';
import { logger } from '../core/logger';

export class TransactionRepository {
  public async create(data: any) {
    try {
      return await prisma.transactions.create({ data });
    } catch (error: any) {
      logger.error('Error creating transaction', { error: error.message, data });
      throw error;
    }
  }

  public async findByHash(hash: string) {
    return await prisma.transactions.findUnique({
      where: { txhash: hash },
    });
  }

  public async count() {
    return await prisma.transactions.count();
  }
}

export const transactionRepository = new TransactionRepository();
