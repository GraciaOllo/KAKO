import { Router } from 'express';
import { auth } from '../middlewares/auth.js';
import * as c from '../controllers/order.controller.js';

const router = Router();

router.use(auth);

router.post('/', c.createOrders);
router.get('/me', c.myOrders);
router.get('/sales', c.mySales);
router.get('/:id', c.getOrder);
router.patch('/:id/statut', c.updateStatut);
router.patch('/:id/confirmer-livraison', c.confirmerLivraison);
router.patch('/:id/annuler', c.cancelOrder);

export default router;
