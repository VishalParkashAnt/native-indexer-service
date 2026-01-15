import { Request, Response } from 'express';
import { BaseController } from './base.controller';
import { blockRepository } from '../../repositories/block.repository';

export class BlockController extends BaseController {
  public getLatestBlock = async (req: Request, res: Response) => {
    try {
      const height = await blockRepository.getLatestHeight();
      const block = await blockRepository.findByHeight(height);
      return this.ok(res, block);
    } catch (error: any) {
      return this.fail(res, error, 'Failed to get latest block');
    }
  };

  public getBlockByHeight = async (req: Request, res: Response) => {
    try {
      const height = parseInt(req.params.height, 10);
      if (isNaN(height)) {
        return this.clientError(res, 'Invalid block height');
      }
      const block = await blockRepository.findByHeight(height);
      if (!block) {
        return this.notFound(res, 'Block not found');
      }
      return this.ok(res, block);
    } catch (error: any) {
      return this.fail(res, error, 'Failed to get block');
    }
  };
}

export const blockController = new BlockController();
