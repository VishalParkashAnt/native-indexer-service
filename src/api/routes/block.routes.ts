import { Router } from 'express';
import { blockController } from '../controllers/block.controller';

const router = Router();

router.get('/latest', blockController.getLatestBlock);
router.get('/:height', blockController.getBlockByHeight);

export default router;
