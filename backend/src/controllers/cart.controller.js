import mongoose from 'mongoose';
import Cart from '../models/Cart.js';
import Product from '../models/Product.js';
import { handle, httpError } from '../utils/handle.js';

const assertId = (id) => {
  if (!mongoose.isValidObjectId(id)) throw httpError(400, 'Identifiant de produit invalide');
};

const parseQuantite = (value, defaut = 1) => {
  if (value === undefined) return defaut;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1) throw httpError(400, 'La quantité doit être un entier supérieur ou égal à 1');
  return n;
};

// Construit la réponse du panier : lignes enrichies, sous-totaux, total des articles disponibles
async function cartView(userId) {
  const cart = await Cart.findOne({ user: userId })
    .populate({ path: 'items.produit', select: 'titre prix images statut quantite ville vendeur' })
    .lean();

  const items = (cart?.items ?? [])
    .filter((l) => l.produit) // annonce supprimée : ligne ignorée
    .map((l) => {
      const disponible = l.produit.statut === 'PUBLIE' && l.produit.quantite >= l.quantite;
      return { produit: l.produit, quantite: l.quantite, sousTotal: l.produit.prix * l.quantite, disponible };
    });

  return {
    items,
    total: items.filter((l) => l.disponible).reduce((sum, l) => sum + l.sousTotal, 0),
    nombreArticles: items.reduce((sum, l) => sum + l.quantite, 0),
    indisponibles: items.filter((l) => !l.disponible).length
  };
}

const getOrCreateCart = async (userId) =>
  (await Cart.findOne({ user: userId })) || (await Cart.create({ user: userId, items: [] }));

// GET /api/cart
export const getCart = handle(async (req, res) => {
  res.json(await cartView(req.user._id));
});

// POST /api/cart/items  { produitId, quantite? }
export const addItem = handle(async (req, res) => {
  const { produitId } = req.body;
  assertId(produitId);
  const quantite = parseQuantite(req.body.quantite);

  const produit = await Product.findById(produitId);
  if (!produit || produit.statut !== 'PUBLIE') throw httpError(404, "Cette annonce n'est plus disponible");
  if (String(produit.vendeur) === String(req.user._id)) {
    throw httpError(400, 'Vous ne pouvez pas acheter votre propre annonce');
  }

  const cart = await getOrCreateCart(req.user._id);
  const ligne = cart.items.find((l) => String(l.produit) === String(produit._id));
  const nouvelleQuantite = (ligne?.quantite ?? 0) + quantite;
  if (nouvelleQuantite > produit.quantite) {
    throw httpError(409, `Stock insuffisant : ${produit.quantite} exemplaire(s) disponible(s)`);
  }

  if (ligne) ligne.quantite = nouvelleQuantite;
  else cart.items.push({ produit: produit._id, quantite });
  await cart.save();

  res.status(201).json(await cartView(req.user._id));
});

// PATCH /api/cart/items/:produitId  { quantite }
export const updateItem = handle(async (req, res) => {
  assertId(req.params.produitId);
  if (req.body.quantite === undefined) throw httpError(400, 'La quantité est obligatoire');
  const quantite = parseQuantite(req.body.quantite);

  const cart = await Cart.findOne({ user: req.user._id });
  const ligne = cart?.items.find((l) => String(l.produit) === req.params.produitId);
  if (!ligne) throw httpError(404, "Cet article n'est pas dans votre panier");

  const produit = await Product.findById(req.params.produitId);
  if (!produit || produit.statut !== 'PUBLIE') throw httpError(409, "Cette annonce n'est plus disponible");
  if (quantite > produit.quantite) {
    throw httpError(409, `Stock insuffisant : ${produit.quantite} exemplaire(s) disponible(s)`);
  }

  ligne.quantite = quantite;
  await cart.save();
  res.json(await cartView(req.user._id));
});

// DELETE /api/cart/items/:produitId
export const removeItem = handle(async (req, res) => {
  assertId(req.params.produitId);
  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart || !cart.items.some((l) => String(l.produit) === req.params.produitId)) {
    throw httpError(404, "Cet article n'est pas dans votre panier");
  }
  cart.items = cart.items.filter((l) => String(l.produit) !== req.params.produitId);
  await cart.save();
  res.json(await cartView(req.user._id));
});

// DELETE /api/cart
export const clearCart = handle(async (req, res) => {
  await Cart.updateOne({ user: req.user._id }, { $set: { items: [] } });
  res.json(await cartView(req.user._id));
});
