import { Request, Response } from 'express';
import { BaseController } from './base.controller';
import { transactionRepository } from '../../repositories/transaction.repository';

export class TransactionController extends BaseController {
  public getTransactionByHash = async (req: Request, res: Response) => {
    try {
      const { hash } = req.params;
      const transaction = await transactionRepository.findByHash(hash);
      if (!transaction) {
        return this.notFound(res, 'Transaction not found');
      }
      return this.ok(res, transaction);
    } catch (error: any) {
      return this.fail(res, error, 'Failed to get transaction');
    }
  };
}

export const transactionController = new TransactionController();
