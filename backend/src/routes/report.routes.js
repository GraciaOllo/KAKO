import { Router } from 'express';
import { auth } from '../middlewares/auth.js';
import { createReport } from '../controllers/report.controller.js';

const router = Router();

router.post('/', auth, createReport);

export default router;
