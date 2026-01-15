import { prisma } from '../core/database';
import { logger } from '../core/logger';

export class UserRepository {
  public async upsert(address: string) {
    try {
      if (!address) return null;
      
      return await prisma.users.upsert({
        where: { address },
        update: { txn: { increment: 1 } },
        create: { address, txn: 1 },
      });
    } catch (error: any) {
      logger.error('Error upserting user', { error: error.message, address });
      throw error;
    }
  }

  public async count() {
    return await prisma.users.count();
  }
}

export const userRepository = new UserRepository();
