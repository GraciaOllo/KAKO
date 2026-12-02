import { Router } from 'express';
import { auth, restrictTo } from '../middlewares/auth.js';
import { getStats } from '../controllers/admin.controller.js';

const router = Router();

router.get('/stats', auth, restrictTo('ADMIN'), getStats);

export default router;
