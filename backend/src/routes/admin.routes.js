import { Router } from 'express';
import { auth, restrictTo } from '../middlewares/auth.js';
import { getStats } from '../controllers/admin.controller.js';
import { listEscrowOrders, libererPaiement, rembourserPaiement } from '../controllers/order.controller.js';
import { listReports, updateReportStatus } from '../controllers/report.controller.js';

const router = Router();

router.get('/stats', auth, restrictTo('ADMIN'), getStats);
router.get('/orders/escrow', auth, restrictTo('ADMIN'), listEscrowOrders);
router.patch('/orders/:id/liberer', auth, restrictTo('ADMIN'), libererPaiement);
router.patch('/orders/:id/rembourser', auth, restrictTo('ADMIN'), rembourserPaiement);
router.get('/reports', auth, restrictTo('ADMIN'), listReports);
router.patch('/reports/:id', auth, restrictTo('ADMIN'), updateReportStatus);

export default router;
