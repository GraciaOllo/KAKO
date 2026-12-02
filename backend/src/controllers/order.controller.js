import crypto from 'crypto';
import mongoose from 'mongoose';
import Cart from '../models/Cart.js';
import Order, { ORDER_STATUTS, PAYMENT_MODES } from '../models/Order.js';
import User from '../models/User.js';
import { reserveStock, releaseStock } from '../utils/stock.js';
import { handle, httpError } from '../utils/handle.js';

const ADMIN_ROLE = 'ADMIN';

// Flux sécurisé : paiement simulé → séquestre → expédition → confirmation client → décaissement admin
const REQUIRED_PREVIOUS = { EXPEDIEE: 'PAYEE' };
// Statuts depuis lesquels une annulation est possible, selon qui annule
const CANCELLABLE_FROM = {
  acheteur: ['EN_ATTENTE', 'PAYEE'],
  vendeur: ['EN_ATTENTE', 'PAYEE'],
  admin: ['EN_ATTENTE', 'PAYEE', 'EXPEDIEE', 'CONFIRMEE_LIVRAISON']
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
      const total = items.reduce((sum, i) => sum + i.prix * i.quantite, 0);
      const order = await Order.create({
        acheteur: req.user._id,
        vendeur,
        items: items.map(({ produit, titre, image, prix, quantite }) => ({ produit, titre, image, prix, quantite })),
        total,
        statut: 'PAYEE',
        modePaiement,
        paiement: {
          reference: `SIM-${crypto.randomBytes(8).toString('hex').toUpperCase()}`,
          statut: 'EN_SECURITE',
          montant: total,
          payeLe: new Date()
        },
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

// PATCH /api/orders/:id/statut  { statut: 'EXPEDIEE' }  (vendeur uniquement)
export const updateStatut = handle(async (req, res) => {
  const { statut } = req.body;
  if (statut !== 'EXPEDIEE') throw httpError(400, 'Le vendeur peut uniquement marquer une commande comme livrée');

  const order = await loadOrder(req.params.id);
  if (!sameId(order.vendeur, req.user._id)) {
    throw httpError(403, 'Seul le vendeur peut déclarer la commande livrée');
  }

  const updated = await Order.findOneAndUpdate(
    { _id: order._id, statut: 'PAYEE', 'paiement.statut': 'EN_SECURITE' },
    { $set: { statut: 'EXPEDIEE' } },
    { returnDocument: 'after' }
  ).populate('acheteur', 'nom ville').populate('vendeur', 'nom ville');
  if (!updated) throw httpError(409, 'Transition impossible : la commande doit être payée en simulation et pas encore déclarée livrée');
  res.json(updated);
});

// PATCH /api/orders/:id/confirmer-livraison  (acheteur uniquement)
export const confirmerLivraison = handle(async (req, res) => {
  const order = await loadOrder(req.params.id);
  if (!sameId(order.acheteur, req.user._id)) {
    throw httpError(403, 'Seul l’acheteur peut confirmer la livraison');
  }

  const updated = await Order.findOneAndUpdate(
    { _id: order._id, statut: 'EXPEDIEE', 'paiement.statut': 'EN_SECURITE' },
    {
      $set: {
        statut: 'CONFIRMEE_LIVRAISON',
        'paiement.livraisonConfirmeLe': new Date(),
        'paiement.commentaireAdmin': req.body?.commentaire?.trim().slice(0, 300) || undefined
      }
    },
    { returnDocument: 'after' }
  ).populate('acheteur', 'nom ville').populate('vendeur', 'nom ville');
  if (!updated) throw httpError(409, 'Cette commande ne peut pas encore être confirmée');
  res.json(updated);
});

// Les routes admin suivantes sont chargées avec auth + rôle ADMIN
export const listEscrowOrders = handle(async (req, res) => {
  const [enAttente, totalEnSecurite, libere, rembourse] = await Promise.all([
    Order.find({
      statut: 'CONFIRMEE_LIVRAISON',
      'paiement.statut': { $in: ['EN_SECURITE', 'LIBERATION_EN_COURS'] }
    })
      .populate('acheteur', 'nom ville')
      .populate('vendeur', 'nom ville')
      .sort('-paiement.livraisonConfirmeLe')
      .lean(),
    Order.aggregate([
      { $match: { 'paiement.statut': { $in: ['EN_SECURITE', 'LIBERATION_EN_COURS'] } } },
      { $group: { _id: null, montant: { $sum: '$paiement.montant' }, nombre: { $sum: 1 } } }
    ]),
    Order.aggregate([
      { $match: { 'paiement.statut': 'LIBERE' } },
      { $group: { _id: null, montant: { $sum: '$paiement.montant' }, nombre: { $sum: 1 } } }
    ]),
    Order.aggregate([
      { $match: { 'paiement.statut': 'REMBOURSE' } },
      { $group: { _id: null, montant: { $sum: '$paiement.montant' }, nombre: { $sum: 1 } } }
    ])
  ]);
  res.json({
    enAttente,
    securise: { nombre: totalEnSecurite[0]?.nombre || 0, montant: totalEnSecurite[0]?.montant || 0 },
    libere: { nombre: libere[0]?.nombre || 0, montant: libere[0]?.montant || 0 },
    rembourse: { nombre: rembourse[0]?.nombre || 0, montant: rembourse[0]?.montant || 0 }
  });
});

export const libererPaiement = handle(async (req, res) => {
  const order = await loadOrder(req.params.id);
  if (order.statut === 'TERMINEE' && order.paiement?.statut === 'LIBERE') {
    const seller = await User.findById(order.vendeur._id).select('portefeuille.transactions');
    const existing = seller?.portefeuille?.transactions?.find(
      (transaction) => sameId(transaction.commande, order._id),
    );
    if (existing) return res.json(order);
  }
  if (
    order.statut !== 'CONFIRMEE_LIVRAISON' ||
    !['EN_SECURITE', 'LIBERATION_EN_COURS'].includes(order.paiement?.statut)
  ) {
    throw httpError(409, 'Le paiement ne peut être libéré qu’après confirmation de livraison par l’acheteur');
  }

  if (order.paiement.statut === 'EN_SECURITE') {
    const referenceDecaissement = `REL-${crypto.randomBytes(8).toString('hex').toUpperCase()}`;
    const claimed = await Order.findOneAndUpdate(
      { _id: order._id, statut: 'CONFIRMEE_LIVRAISON', 'paiement.statut': 'EN_SECURITE' },
      {
        $set: {
          'paiement.statut': 'LIBERATION_EN_COURS',
          'paiement.referenceDecaissement': referenceDecaissement,
          'paiement.commentaireAdmin': req.body?.commentaire?.trim().slice(0, 300) || 'Validation administrateur en cours'
        }
      },
      { returnDocument: 'after' }
    );
    if (!claimed) throw httpError(409, 'La commande a été modifiée. Actualisez la page et réessayez.');
    order.paiement = claimed.paiement;
  }

  const referenceDecaissement = order.paiement.referenceDecaissement;
  const credited = await User.findOneAndUpdate(
    {
      _id: order.vendeur._id,
      'portefeuille.transactions.commande': { $ne: order._id }
    },
    {
      $inc: { 'portefeuille.solde': order.total },
      $push: {
        'portefeuille.transactions': {
          type: 'CREDIT_VENTE',
          commande: order._id,
          reference: referenceDecaissement,
          montant: order.total,
          libelle: `Vente réglée · ${order.reference}`,
          createdAt: new Date()
        }
      }
    },
    { returnDocument: 'after' }
  );
  if (!credited) {
    const seller = await User.findById(order.vendeur._id).select('portefeuille.transactions');
    const existing = seller?.portefeuille?.transactions?.find(
      (transaction) => sameId(transaction.commande, order._id),
    );
    if (!existing) throw httpError(404, 'Compte du vendeur introuvable ; le versement reste à traiter');
  }

  const updated = await Order.findOneAndUpdate(
    { _id: order._id, statut: 'CONFIRMEE_LIVRAISON', 'paiement.statut': 'LIBERATION_EN_COURS' },
    {
      $set: {
        statut: 'TERMINEE',
        'paiement.statut': 'LIBERE',
        'paiement.libereLe': new Date(),
        'paiement.commentaireAdmin': req.body?.commentaire?.trim().slice(0, 300) || 'Versement simulé ajouté au portefeuille du vendeur'
      }
    },
    { returnDocument: 'after' }
  ).populate('acheteur', 'nom ville').populate('vendeur', 'nom ville');
  if (updated) return res.json(updated);

  const current = await Order.findById(order._id)
    .populate('acheteur', 'nom ville')
    .populate('vendeur', 'nom ville');
  if (current?.statut === 'TERMINEE' && current.paiement?.statut === 'LIBERE') {
    return res.json(current);
  }
  throw httpError(409, 'Le crédit est enregistré mais le statut doit être réconcilié ; relancez la validation administrateur');
});

export const rembourserPaiement = handle(async (req, res) => {
  const order = await loadOrder(req.params.id);
  if (!['PAYEE', 'EXPEDIEE', 'CONFIRMEE_LIVRAISON'].includes(order.statut) || order.paiement?.statut !== 'EN_SECURITE') {
    throw httpError(409, 'Cette commande ne peut pas être remboursée');
  }
  const referenceRemboursement = `REF-${crypto.randomBytes(8).toString('hex').toUpperCase()}`;
  const updated = await Order.findOneAndUpdate(
    { _id: order._id, statut: order.statut, 'paiement.statut': 'EN_SECURITE' },
    {
      $set: {
        statut: 'ANNULEE',
        'paiement.statut': 'REMBOURSE',
        'paiement.rembourseLe': new Date(),
        'paiement.referenceRemboursement': referenceRemboursement,
        'paiement.commentaireAdmin': req.body?.commentaire?.trim().slice(0, 300) || 'Remboursement simulé validé par l’administrateur'
      }
    },
    { returnDocument: 'after' }
  ).populate('acheteur', 'nom ville').populate('vendeur', 'nom ville');
  if (!updated) throw httpError(409, 'Remboursement déjà effectué ou commande modifiée');
  await releaseStock(order.items);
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
    {
      _id: order._id,
      statut: { $in: CANCELLABLE_FROM[role] },
      'paiement.statut': { $ne: 'LIBERATION_EN_COURS' }
    },
    {
      $set:
        order.paiement?.statut === 'EN_SECURITE'
          ? {
              statut: 'ANNULEE',
              'paiement.statut': 'REMBOURSE',
              'paiement.rembourseLe': new Date(),
              'paiement.referenceRemboursement': `REF-${crypto.randomBytes(8).toString('hex').toUpperCase()}`,
              'paiement.commentaireAdmin': 'Remboursement automatique suite à l’annulation'
            }
          : { statut: 'ANNULEE' }
    },
    { returnDocument: 'after' }
  )
    .populate('acheteur', 'nom ville')
    .populate('vendeur', 'nom ville');
  if (!updated) throw httpError(409, `Annulation impossible : la commande est « ${order.statut} »`);

  await releaseStock(order.items);
  res.json(updated);
});
