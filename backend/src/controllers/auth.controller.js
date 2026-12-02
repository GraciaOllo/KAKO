import User, { MIN_PASSWORD_LENGTH } from '../models/User.js';
import { signToken } from '../utils/token.js';
import { handle, httpError } from '../utils/handle.js';

const isText = (v) => typeof v === 'string';

// POST /api/auth/register  { email, nom, ville?, telephone?, motDePasse }
export const register = handle(async (req, res) => {
  const { email, nom, ville, telephone, motDePasse } = req.body;
  if (!isText(email) || !email.trim()) throw httpError(400, "L'adresse e-mail est obligatoire");
  if (!isText(nom) || !nom.trim()) throw httpError(400, 'Le nom est obligatoire');
  if (!isText(motDePasse) || motDePasse.length < MIN_PASSWORD_LENGTH) {
    throw httpError(400, `Le mot de passe doit contenir au moins ${MIN_PASSWORD_LENGTH} caractères`);
  }

  // Le rôle n'est jamais lu depuis la requête : un nouveau compte est toujours USER
  const user = await User.create({ email, nom, ville, telephone, motDePasse });
  res.status(201).json({ token: signToken(user._id), user });
});

// POST /api/auth/login  { email, motDePasse }
export const login = handle(async (req, res) => {
  const { email, motDePasse } = req.body;
  if (!isText(email) || !isText(motDePasse)) throw httpError(400, 'E-mail et mot de passe obligatoires');

  const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+motDePasse');
  // Même message pour un e-mail inconnu et un mauvais mot de passe (ne pas révéler quels comptes existent)
  if (!user || !(await user.verifierMotDePasse(motDePasse))) {
    throw httpError(401, 'E-mail ou mot de passe incorrect');
  }
  if (!user.actif) throw httpError(403, 'Ce compte a été désactivé');

  res.json({ token: signToken(user._id), user });
});

// GET /api/auth/me
export const me = handle(async (req, res) => {
  res.json({ user: req.user });
});
