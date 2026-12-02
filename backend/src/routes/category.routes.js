import { Router } from 'express';
// Voir product.routes.js : middlewares fournis par le module utilisateurs (Membre 5)
import { auth, restrictTo } from '../middlewares/auth.js';
import * as c from '../controllers/category.controller.js';

const router = Router();

// Lecture publique
router.get('/', c.listCategories);
router.get('/:id', c.getCategory);

// Gestion réservée à l'administrateur
router.post('/', auth, restrictTo('ADMIN'), c.createCategory);
router.put('/:id', auth, restrictTo('ADMIN'), c.updateCategory);
router.delete('/:id', auth, restrictTo('ADMIN'), c.deleteCategory);

export default router;
