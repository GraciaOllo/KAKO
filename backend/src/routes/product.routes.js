import { Router } from 'express';
// Middlewares d'authentification fournis par le module utilisateurs (Membre 5) :
//   auth            -> vérifie le jeton et place l'utilisateur dans req.user (avec _id et role)
//   restrictTo(...) -> limite l'accès à certains rôles
// Adapter ces noms/chemin à ceux du backend utilisateurs si besoin.
import { auth, restrictTo } from '../middlewares/auth.js';
import { uploadImages } from '../middlewares/upload.js';
import * as c from '../controllers/product.controller.js';

const router = Router();

// Public
router.get('/', c.listProducts);

// Espace vendeur (déclarées AVANT /:id pour que « me » ne soit pas pris pour un identifiant)
router.get('/me', auth, c.myProducts);
router.get('/me/:id', auth, c.myProduct);

// Administration / modération
router.get('/admin/all', auth, restrictTo('ADMIN'), c.adminListProducts);
router.patch('/:id/moderation', auth, restrictTo('ADMIN'), c.moderateProduct);

router.get('/:id', c.getProduct);
router.post('/', auth, uploadImages, c.createProduct);
router.patch('/:id', auth, uploadImages, c.updateProduct);
router.patch('/:id/statut', auth, c.changeStatut);
router.delete('/:id', auth, c.deleteProduct);

export default router;
