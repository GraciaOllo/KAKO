import { Router } from 'express';
import { auth } from '../middlewares/auth.js';
import * as c from '../controllers/cart.controller.js';

const router = Router();

router.use(auth); // toutes les routes du panier exigent d'être connecté

router.get('/', c.getCart);
router.post('/items', c.addItem);
router.patch('/items/:produitId', c.updateItem);
router.delete('/items/:produitId', c.removeItem);
router.delete('/', c.clearCart);

export default router;
