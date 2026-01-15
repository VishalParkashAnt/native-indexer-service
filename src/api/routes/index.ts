import { Router } from 'express';
import blockRoutes from './block.routes';
import transactionRoutes from './transaction.routes';

export default () => {
  const router = Router();

  router.use('/blocks', blockRoutes);
  router.use('/transactions', transactionRoutes);

  router.get('/health', (req, res) => {
    res.json({ status: 'ok' });
  });

  return router;
};
