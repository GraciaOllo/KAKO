import mongoose from 'mongoose';
import Product, { ETATS, MAX_IMAGES } from '../models/Product.js';
import Category from '../models/Category.js';
import { slugify, escapeRegex } from '../utils/slugify.js';
import { handle, httpError } from '../utils/handle.js';
import { publicPaths, removeFiles } from '../middlewares/upload.js';

// Valeur du rôle administrateur : à aligner avec le modèle User (backend utilisateurs)
const ADMIN_ROLE = 'ADMIN';

// Champs que le vendeur a le droit de renseigner (liste blanche : jamais vendeur, vues, motifModeration…)
const EDITABLE_FIELDS = ['titre', 'description', 'prix', 'etat', 'quantite', 'ville'];
// Statuts que le vendeur peut choisir lui-même (SUSPENDU est réservé à la modération)
const SELLER_STATUTS = ['BROUILLON', 'PUBLIE', 'VENDU'];
const SORTS = ['createdAt', '-createdAt', 'prix', '-prix', 'vues', '-vues'];

const VENDEUR_PUBLIC_FIELDS = 'nom ville';

const assertId = (id, label = 'Identifiant') => {
  if (!mongoose.isValidObjectId(id)) throw httpError(400, `${label} invalide`);
};

const toArray = (value) => (value === undefined ? [] : Array.isArray(value) ? value : [value]);

const isOwner = (product, user) => String(product.vendeur?._id ?? product.vendeur) === String(user._id);

function pagination(query) {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || 12, 1), 50);
  return { page, limit, skip: (page - 1) * limit };
}

async function categoryIdsWithChildren(categoryId) {
  assertId(categoryId, 'Catégorie');
  const enfants = await Category.find({ parent: categoryId }).distinct('_id');
  return [categoryId, ...enfants];
}

// Construit le filtre de recherche commun au catalogue public et à l'administration
async function buildFilter(query, base = {}) {
  const filter = { ...base };
  const { q, categorie, prixMin, prixMax, etat, ville, vendeur } = query;

  if (q?.trim()) {
    const rx = new RegExp(escapeRegex(q.trim()), 'i');
    const matchingCategories = await Category.find({ actif: true, nom: rx }).distinct('_id');
    const matchingSubcategories = matchingCategories.length
      ? await Category.find({ actif: true, parent: { $in: matchingCategories } }).distinct('_id')
      : [];
    const categoryIds = [...matchingCategories, ...matchingSubcategories];
    filter.$or = [{ titre: rx }, { description: rx }];
    if (categoryIds.length) filter.$or.push({ categorie: { $in: categoryIds } });
  }
  if (categorie) filter.categorie = { $in: await categoryIdsWithChildren(categorie) };
  if (vendeur) {
    assertId(vendeur, 'Vendeur');
    filter.vendeur = vendeur;
  }
  if (etat) {
    const etats = String(etat).split(',').filter((e) => ETATS.includes(e));
    if (etats.length) filter.etat = { $in: etats };
  }
  if (ville?.trim()) filter.ville = new RegExp(`^${escapeRegex(ville.trim())}$`, 'i');

  const min = Number(prixMin);
  const max = Number(prixMax);
  if ((prixMin !== undefined && !Number.isNaN(min)) || (prixMax !== undefined && !Number.isNaN(max))) {
    filter.prix = {};
    if (prixMin !== undefined && !Number.isNaN(min)) filter.prix.$gte = min;
    if (prixMax !== undefined && !Number.isNaN(max)) filter.prix.$lte = max;
  }
  return filter;
}

async function paginatedList(filter, query) {
  const { page, limit, skip } = pagination(query);
  const sort = SORTS.includes(query.sort) ? query.sort : '-createdAt';
  const [data, total] = await Promise.all([
    Product.find(filter)
      .populate('categorie', 'nom slug')
      .populate('vendeur', VENDEUR_PUBLIC_FIELDS)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
    Product.countDocuments(filter)
  ]);
  return { data, total, page, pages: Math.ceil(total / limit) };
}

// ---------- Publication ----------

// POST /api/products  (utilisateur connecté, multipart/form-data, champ « images »)
export const createProduct = handle(async (req, res) => {
  const newFiles = req.files || [];
  try {
    const { titre, categorie, statut } = req.body;
    if (!titre?.trim()) throw httpError(400, 'Le titre est obligatoire');
    assertId(categorie, 'Catégorie');
    const cat = await Category.findOne({ _id: categorie, actif: true });
    if (!cat) throw httpError(400, 'Catégorie introuvable ou inactive');

    const data = {};
    for (const f of EDITABLE_FIELDS) if (req.body[f] !== undefined) data[f] = req.body[f];

    const product = await Product.create({
      ...data,
      categorie: cat._id,
      vendeur: req.user._id,
      statut: ['BROUILLON', 'PUBLIE'].includes(statut) ? statut : 'PUBLIE',
      images: publicPaths(newFiles),
      slug: `${slugify(titre)}-${Date.now().toString(36)}`
    });
    res.status(201).json(product);
  } catch (err) {
    await removeFiles(newFiles); // pas d'image orpheline si la création échoue
    throw err;
  }
});

// ---------- Consultation ----------

// GET /api/products  (public) : uniquement les annonces PUBLIE
export const listProducts = handle(async (req, res) => {
  const filter = await buildFilter(req.query, { statut: 'PUBLIE' });
  res.json(await paginatedList(filter, req.query));
});

// GET /api/products/:id  (public) : annonces PUBLIE ou VENDU ; incrémente le compteur de vues
export const getProduct = handle(async (req, res) => {
  assertId(req.params.id);
  const product = await Product.findOneAndUpdate(
    { _id: req.params.id, statut: { $in: ['PUBLIE', 'VENDU'] } },
    { $inc: { vues: 1 } },
    { returnDocument: 'after' }
  )
    .populate('categorie', 'nom slug')
    .populate('vendeur', VENDEUR_PUBLIC_FIELDS);
  if (!product) throw httpError(404, 'Produit introuvable');
  res.json(product);
});

// GET /api/products/me  (connecté) : toutes mes annonces, tous statuts
export const myProducts = handle(async (req, res) => {
  const base = { vendeur: req.user._id };
  if (req.query.statut) base.statut = req.query.statut;
  const filter = await buildFilter({ ...req.query, vendeur: undefined }, base);
  res.json(await paginatedList(filter, req.query));
});

// GET /api/products/me/:id  (propriétaire) : une de mes annonces, tous statuts (formulaire de modification)
export const myProduct = handle(async (req, res) => {
  assertId(req.params.id);
  const product = await Product.findOne({ _id: req.params.id, vendeur: req.user._id }).populate('categorie', 'nom slug');
  if (!product) throw httpError(404, 'Produit introuvable');
  res.json(product);
});

// ---------- Modification ----------

// PATCH /api/products/:id  (propriétaire)
// Champs : titre, description, prix, etat, quantite, ville, categorie, statut
// supprimerImages : chemins d'images à retirer ; images : nouveaux fichiers à ajouter
export const updateProduct = handle(async (req, res) => {
  const newFiles = req.files || [];
  try {
    assertId(req.params.id);
    const product = await Product.findById(req.params.id);
    if (!product) throw httpError(404, 'Produit introuvable');
    if (!isOwner(product, req.user)) throw httpError(403, 'Vous ne pouvez modifier que vos propres annonces');
    if (product.statut === 'SUSPENDU') throw httpError(403, 'Annonce suspendue par la modération');
    if (product.statut === 'VENDU') throw httpError(409, 'Une annonce vendue ne peut plus être modifiée');

    for (const f of EDITABLE_FIELDS) if (req.body[f] !== undefined) product[f] = req.body[f];

    if (req.body.titre !== undefined && !String(req.body.titre).trim()) {
      throw httpError(400, 'Le titre est obligatoire');
    }
    if (req.body.categorie !== undefined) {
      assertId(req.body.categorie, 'Catégorie');
      const cat = await Category.findOne({ _id: req.body.categorie, actif: true });
      if (!cat) throw httpError(400, 'Catégorie introuvable ou inactive');
      product.categorie = cat._id;
    }
    if (req.body.statut !== undefined) {
      if (!SELLER_STATUTS.includes(req.body.statut)) throw httpError(400, 'Statut non autorisé');
      product.statut = req.body.statut;
    }

    const aSupprimer = toArray(req.body.supprimerImages).filter((p) => product.images.includes(p));
    const restantes = product.images.filter((p) => !aSupprimer.includes(p));
    if (restantes.length + newFiles.length > MAX_IMAGES) {
      throw httpError(400, `${MAX_IMAGES} images maximum par annonce`);
    }
    product.images = [...restantes, ...publicPaths(newFiles)];

    await product.save();
    await removeFiles(aSupprimer); // supprimées du disque seulement après sauvegarde réussie
    res.json(product);
  } catch (err) {
    await removeFiles(newFiles);
    throw err;
  }
});

// PATCH /api/products/:id/statut  (propriétaire) : BROUILLON, PUBLIE ou VENDU
export const changeStatut = handle(async (req, res) => {
  assertId(req.params.id);
  const { statut } = req.body;
  if (!SELLER_STATUTS.includes(statut)) throw httpError(400, 'Statut non autorisé');
  const product = await Product.findById(req.params.id);
  if (!product) throw httpError(404, 'Produit introuvable');
  if (!isOwner(product, req.user)) throw httpError(403, 'Accès refusé');
  if (product.statut === 'SUSPENDU') throw httpError(403, 'Annonce suspendue par la modération');
  product.statut = statut;
  await product.save();
  res.json(product);
});

// ---------- Suppression ----------

// DELETE /api/products/:id  (propriétaire ou administrateur)
export const deleteProduct = handle(async (req, res) => {
  assertId(req.params.id);
  const product = await Product.findById(req.params.id);
  if (!product) throw httpError(404, 'Produit introuvable');
  if (!isOwner(product, req.user) && req.user.role !== ADMIN_ROLE) {
    throw httpError(403, 'Accès refusé');
  }
  await product.deleteOne();
  await removeFiles(product.images);
  res.status(204).end();
});

// ---------- Modération (administrateur) ----------

// GET /api/products/admin/all  : tous les statuts, mêmes filtres que le catalogue + ?statut=
export const adminListProducts = handle(async (req, res) => {
  const base = {};
  if (req.query.statut) base.statut = req.query.statut;
  const filter = await buildFilter(req.query, base);
  res.json(await paginatedList(filter, req.query));
});

// PATCH /api/products/:id/moderation  { statut: 'SUSPENDU' | 'PUBLIE', motif }
export const moderateProduct = handle(async (req, res) => {
  assertId(req.params.id);
  const { statut, motif } = req.body;
  if (!['SUSPENDU', 'PUBLIE'].includes(statut)) throw httpError(400, 'Statut de modération invalide');
  if (statut === 'SUSPENDU' && !motif?.trim()) throw httpError(400, 'Un motif est obligatoire pour suspendre');

  const product = await Product.findById(req.params.id);
  if (!product) throw httpError(404, 'Produit introuvable');
  if (product.statut === 'VENDU') throw httpError(409, 'Une annonce vendue ne peut plus être modérée');

  product.statut = statut;
  product.motifModeration = statut === 'SUSPENDU' ? motif.trim() : undefined;
  await product.save();
  res.json(product);
});
