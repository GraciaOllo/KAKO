import User from '../models/User.js';
import { verifyToken } from '../utils/token.js';

// Vérifie le jeton « Authorization: Bearer <jeton> » et place l'utilisateur dans req.user
export async function auth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'Authentification requise' });

  let payload;
  try {
    payload = verifyToken(token);
  } catch {
    return res.status(401).json({ message: 'Session expirée ou jeton invalide' });
  }

  const user = await User.findById(payload.id);
  if (!user || !user.actif) return res.status(401).json({ message: 'Compte introuvable ou désactivé' });

  req.user = user;
  next();
}

// Limite l'accès à certains rôles : restrictTo('ADMIN')
export const restrictTo =
  (...roles) =>
  (req, res, next) =>
    roles.includes(req.user?.role) ? next() : res.status(403).json({ message: 'Accès refusé' });
