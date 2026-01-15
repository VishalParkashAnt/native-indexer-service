import { Router } from 'express';
import { transactionController } from '../controllers/transaction.controller';

const router = Router();

router.get('/:hash', transactionController.getTransactionByHash);

export default router;
