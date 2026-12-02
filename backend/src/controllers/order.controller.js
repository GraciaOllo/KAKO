import mongoose from 'mongoose';
import Cart from '../models/Cart.js';
import Order, { ORDER_STATUTS, PAYMENT_MODES } from '../models/Order.js';
import { reserveStock, releaseStock } from '../utils/stock.js';
import { handle, httpError } from '../utils/handle.js';

const ADMIN_ROLE = 'ADMIN';

// Statut précédent exigé pour atteindre chaque nouveau statut (le vendeur fait avancer la commande)
const REQUIRED_PREVIOUS = { PAYEE: 'EN_ATTENTE', EXPEDIEE: 'PAYEE', LIVREE: 'EXPEDIEE' };
// Statuts depuis lesquels une annulation est possible, selon qui annule
const CANCELLABLE_FROM = {
  acheteur: ['EN_ATTENTE'],
  vendeur: ['EN_ATTENTE', 'PAYEE'],
  admin: ['EN_ATTENTE', 'PAYEE', 'EXPEDIEE']
};

const assertId = (id) => {
  if (!mongoose.isValidObjectId(id)) throw httpError(400, 'Identifiant de commande invalide');
};

const sameId = (a, b) => String(a?._id ?? a) === String(b?._id ?? b);

function pagination(query) {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || 10, 1), 50);
  return { page, limit, skip: (page - 1) * limit };
}

async function paginatedOrders(filter, query) {
  const { page, limit, skip } = pagination(query);
  if (query.statut && ORDER_STATUTS.includes(query.statut)) filter.statut = query.statut;
  const [data, total] = await Promise.all([
    Order.find(filter)
      .populate('acheteur', 'nom ville')
      .populate('vendeur', 'nom ville')
      .sort('-createdAt')
      .skip(skip)
      .limit(limit)
      .lean(),
    Order.countDocuments(filter)
  ]);
  return { data, total, page, pages: Math.ceil(total / limit) };
}

async function loadOrder(id) {
  assertId(id);
  const order = await Order.findById(id).populate('acheteur', 'nom ville').populate('vendeur', 'nom ville');
  if (!order) throw httpError(404, 'Commande introuvable');
  return order;
}

// POST /api/orders  { adresseLivraison: { ville, adresse, telephone? }, modePaiement }
// Valide le panier : réserve le stock, crée UNE commande par vendeur, puis vide le panier.
export const createOrders = handle(async (req, res) => {
  const { adresseLivraison, modePaiement } = req.body;
  if (!PAYMENT_MODES.includes(modePaiement)) {
    throw httpError(400, `Mode de paiement invalide (${PAYMENT_MODES.join(', ')})`);
  }
  const ville = adresseLivraison?.ville?.trim();
  const adresse = adresseLivraison?.adresse?.trim();
  if (!ville || !adresse) throw httpError(400, "La ville et l'adresse de livraison sont obligatoires");
  const telephone = adresseLivraison?.telephone?.trim() || req.user.telephone;

  const cart = await Cart.findOne({ user: req.user._id }).populate('items.produit');
  if (!cart || cart.items.length === 0) throw httpError(400, 'Votre panier est vide');

  // 1. Contrôle de chaque ligne
  const lignes = [];
  for (const item of cart.items) {
    const p = item.produit;
    if (!p || p.statut !== 'PUBLIE') {
      throw httpError(409, `L'article « ${p?.titre ?? 'supprimé'} » n'est plus disponible : retirez-le du panier`);
    }
    if (sameId(p.vendeur, req.user._id)) throw httpError(400, 'Vous ne pouvez pas acheter votre propre annonce');
    if (p.quantite < item.quantite) {
      throw httpError(409, `Stock insuffisant pour « ${p.titre} » (${p.quantite} disponible(s))`);
    }
    lignes.push({
      produit: p._id,
      vendeur: p.vendeur,
      titre: p.titre,
      image: p.images?.[0],
      prix: p.prix,
      quantite: item.quantite
    });
  }

  // 2. Réservation atomique du stock (annulée en cas d'échec)
  const reserved = [];
  const created = [];
  try {
    for (const l of lignes) {
      if (!(await reserveStock(l.produit, l.quantite))) {
        throw httpError(409, `« ${l.titre} » vient d'être acheté par quelqu'un d'autre`);
      }
      reserved.push({ produit: l.produit, quantite: l.quantite });
    }

    // 3. Une commande par vendeur
    const parVendeur = new Map();
    for (const l of lignes) {
      const key = String(l.vendeur);
      if (!parVendeur.has(key)) parVendeur.set(key, []);
      parVendeur.get(key).push(l);
    }
    for (const [vendeur, items] of parVendeur) {
      const order = await Order.create({
        acheteur: req.user._id,
        vendeur,
        items: items.map(({ produit, titre, image, prix, quantite }) => ({ produit, titre, image, prix, quantite })),
        total: items.reduce((sum, i) => sum + i.prix * i.quantite, 0),
        modePaiement,
        adresseLivraison: { ville, adresse, telephone }
      });
      created.push(order);
    }

    // 4. Panier vidé
    cart.items = [];
    await cart.save();
    res.status(201).json(created);
  } catch (err) {
    if (created.length) await Order.deleteMany({ _id: { $in: created.map((o) => o._id) } });
    await releaseStock(reserved);
    throw err;
  }
});

// GET /api/orders/me  : historique de mes achats (?statut=&page=&limit=)
export const myOrders = handle(async (req, res) => {
  res.json(await paginatedOrders({ acheteur: req.user._id }, req.query));
});

// GET /api/orders/sales  : commandes reçues pour mes annonces
export const mySales = handle(async (req, res) => {
  res.json(await paginatedOrders({ vendeur: req.user._id }, req.query));
});

// GET /api/orders/:id  : acheteur, vendeur concerné ou administrateur
export const getOrder = handle(async (req, res) => {
  const order = await loadOrder(req.params.id);
  const allowed =
    sameId(order.acheteur, req.user._id) || sameId(order.vendeur, req.user._id) || req.user.role === ADMIN_ROLE;
  if (!allowed) throw httpError(403, 'Accès refusé');
  res.json(order);
});

// PATCH /api/orders/:id/statut  { statut: 'PAYEE' | 'EXPEDIEE' | 'LIVREE' }  (vendeur ou administrateur)
export const updateStatut = handle(async (req, res) => {
  const { statut } = req.body;
  if (!REQUIRED_PREVIOUS[statut]) throw httpError(400, 'Statut invalide (PAYEE, EXPEDIEE ou LIVREE)');

  const order = await loadOrder(req.params.id);
  if (!sameId(order.vendeur, req.user._id) && req.user.role !== ADMIN_ROLE) {
    throw httpError(403, 'Seul le vendeur peut faire avancer la commande');
  }

  // Mise à jour conditionnelle : évite deux changements simultanés
  const updated = await Order.findOneAndUpdate(
    { _id: order._id, statut: REQUIRED_PREVIOUS[statut] },
    { $set: { statut } },
    { returnDocument: 'after' }
  )
    .populate('acheteur', 'nom ville')
    .populate('vendeur', 'nom ville');
  if (!updated) {
    throw httpError(409, `Transition impossible : la commande est « ${order.statut} », attendu « ${REQUIRED_PREVIOUS[statut]} »`);
  }
  res.json(updated);
});

// PATCH /api/orders/:id/annuler  (acheteur, vendeur ou administrateur) : remet les articles en vente
export const cancelOrder = handle(async (req, res) => {
  const order = await loadOrder(req.params.id);

  let role;
  if (req.user.role === ADMIN_ROLE) role = 'admin';
  else if (sameId(order.acheteur, req.user._id)) role = 'acheteur';
  else if (sameId(order.vendeur, req.user._id)) role = 'vendeur';
  else throw httpError(403, 'Accès refusé');

  const updated = await Order.findOneAndUpdate(
    { _id: order._id, statut: { $in: CANCELLABLE_FROM[role] } },
    { $set: { statut: 'ANNULEE' } },
    { returnDocument: 'after' }
  )
    .populate('acheteur', 'nom ville')
    .populate('vendeur', 'nom ville');
  if (!updated) throw httpError(409, `Annulation impossible : la commande est « ${order.statut} »`);

  await releaseStock(order.items);
  res.json(updated);
});
