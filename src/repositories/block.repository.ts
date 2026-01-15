import { prisma } from '../core/database';
import { logger } from '../core/logger';

export class BlockRepository {
  public async create(data: any) {
    try {
      return await prisma.blocks.create({ data });
    } catch (error: any) {
      logger.error('Error creating block', { error: error.message, data });
      throw error;
    }
  }

  public async findByHeight(height: number | bigint) {
    return await prisma.blocks.findUnique({
      where: { blocknumber: BigInt(height) },
    });
  }

  public async getLatestHeight(): Promise<bigint> {
    const latest = await prisma.blocks.findFirst({
      orderBy: { blocknumber: 'desc' },
    });
    return latest?.blocknumber || BigInt(0);
  }

  public async count() {
    return await prisma.blocks.count();
  }
}

export const blockRepository = new BlockRepository();
