import mongoose from 'mongoose';
import User, { ROLES, MIN_PASSWORD_LENGTH } from '../models/User.js';
import { escapeRegex } from '../utils/slugify.js';
import { handle, httpError } from '../utils/handle.js';

const assertId = (id) => {
  if (!mongoose.isValidObjectId(id)) throw httpError(400, 'Identifiant invalide');
};

// PATCH /api/users/me  { nom?, telephone?, ville? }  (l'e-mail et le rôle ne sont pas modifiables ici)
export const updateMe = handle(async (req, res) => {
  const { nom, telephone, ville } = req.body;
  if (nom !== undefined) {
    if (typeof nom !== 'string' || !nom.trim()) throw httpError(400, 'Le nom ne peut pas être vide');
    req.user.nom = nom;
  }
  if (telephone !== undefined) req.user.telephone = telephone;
  if (ville !== undefined) req.user.ville = ville;
  await req.user.save();
  res.json({ user: req.user });
});

// GET /api/users/me/wallet : portefeuille simulé et opérations récentes
export const getMyWallet = handle(async (req, res) => {
  const user = await User.findById(req.user._id).select('portefeuille').lean();
  if (!user) throw httpError(404, 'Utilisateur introuvable');
  const transactions = [...(user.portefeuille?.transactions ?? [])]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 50);
  res.json({
    solde: user.portefeuille?.solde ?? 0,
    transactions,
    simulation: true,
  });
});

// PATCH /api/users/me/password  { ancienMotDePasse, nouveauMotDePasse }
export const changePassword = handle(async (req, res) => {
  const { ancienMotDePasse, nouveauMotDePasse } = req.body;
  if (typeof ancienMotDePasse !== 'string' || typeof nouveauMotDePasse !== 'string') {
    throw httpError(400, "L'ancien et le nouveau mot de passe sont obligatoires");
  }
  if (nouveauMotDePasse.length < MIN_PASSWORD_LENGTH) {
    throw httpError(400, `Le nouveau mot de passe doit contenir au moins ${MIN_PASSWORD_LENGTH} caractères`);
  }
  const user = await User.findById(req.user._id).select('+motDePasse');
  if (!(await user.verifierMotDePasse(ancienMotDePasse))) throw httpError(400, 'Ancien mot de passe incorrect');

  user.motDePasse = nouveauMotDePasse;
  await user.save();
  res.json({ message: 'Mot de passe modifié' });
});

// ---------- Administration des comptes ----------

// GET /api/users  (admin)  ?q=&role=&actif=&page=&limit=
export const listUsers = handle(async (req, res) => {
  const { q, role, actif } = req.query;
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);

  const filter = {};
  if (q?.trim()) {
    const rx = new RegExp(escapeRegex(q.trim()), 'i');
    filter.$or = [{ nom: rx }, { email: rx }];
  }
  if (ROLES.includes(role)) filter.role = role;
  if (actif === 'true' || actif === 'false') filter.actif = actif === 'true';

  const [data, total] = await Promise.all([
    User.find(filter).sort('-createdAt').skip((page - 1) * limit).limit(limit),
    User.countDocuments(filter)
  ]);
  res.json({ data, total, page, pages: Math.ceil(total / limit) });
});

// PATCH /api/users/:id/role  { role }  (admin)
export const setRole = handle(async (req, res) => {
  assertId(req.params.id);
  if (!ROLES.includes(req.body.role)) throw httpError(400, 'Rôle invalide');
  if (String(req.user._id) === req.params.id) throw httpError(409, 'Vous ne pouvez pas modifier votre propre rôle');
  const user = await User.findByIdAndUpdate(req.params.id, { role: req.body.role }, { returnDocument: 'after' });
  if (!user) throw httpError(404, 'Utilisateur introuvable');
  res.json({ user });
});

// PATCH /api/users/:id/actif  { actif }  (admin) : suspendre ou réactiver un compte
export const setActif = handle(async (req, res) => {
  assertId(req.params.id);
  if (typeof req.body.actif !== 'boolean') throw httpError(400, 'Le champ « actif » doit être vrai ou faux');
  if (String(req.user._id) === req.params.id) throw httpError(409, 'Vous ne pouvez pas désactiver votre propre compte');
  const user = await User.findByIdAndUpdate(req.params.id, { actif: req.body.actif }, { returnDocument: 'after' });
  if (!user) throw httpError(404, 'Utilisateur introuvable');
  res.json({ user });
});
