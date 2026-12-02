import { Router } from 'express';
import { auth, restrictTo } from '../middlewares/auth.js';
import * as c from '../controllers/user.controller.js';

const router = Router();

// Profil de l'utilisateur connecté (déclaré avant /:id)
router.get('/me/wallet', auth, c.getMyWallet);
router.patch('/me', auth, c.updateMe);
router.patch('/me/password', auth, c.changePassword);

// Administration des comptes
router.get('/', auth, restrictTo('ADMIN'), c.listUsers);
router.patch('/:id/role', auth, restrictTo('ADMIN'), c.setRole);
router.patch('/:id/actif', auth, restrictTo('ADMIN'), c.setActif);

export default router;
