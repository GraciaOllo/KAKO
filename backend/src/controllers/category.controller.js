import mongoose from 'mongoose';
import Category from '../models/Category.js';
import Product from '../models/Product.js';
import { slugify } from '../utils/slugify.js';
import { handle, httpError } from '../utils/handle.js';

const assertId = (id) => {
  if (!mongoose.isValidObjectId(id)) throw httpError(400, 'Identifiant invalide');
};

// Transforme une liste plate en arbre : [{ ...categorie, enfants: [...] }]
function buildTree(list) {
  const byId = new Map(list.map((c) => [String(c._id), { ...c, enfants: [] }]));
  const roots = [];
  for (const node of byId.values()) {
    const parent = node.parent && byId.get(String(node.parent));
    if (parent) parent.enfants.push(node);
    else roots.push(node);
  }
  const sumCounts = (node) => {
    const childrenTotal = node.enfants.reduce((acc, child) => acc + sumCounts(child), 0);
    node.nbProduits = (node.nbProduits || 0) + childrenTotal;
    return node.nbProduits;
  };
  roots.forEach(sumCounts);
  return roots;
}

// Vérifie qu'un parent n'est ni la catégorie elle-même ni l'un de ses descendants (pas de cycle)
async function assertValidParent(categoryId, parentId) {
  if (!parentId) return;
  assertId(parentId);
  if (categoryId && String(parentId) === String(categoryId)) {
    throw httpError(400, 'Une catégorie ne peut pas être son propre parent');
  }
  let current = await Category.findById(parentId).select('parent');
  if (!current) throw httpError(400, 'Catégorie parente introuvable');
  while (current?.parent) {
    if (categoryId && String(current.parent) === String(categoryId)) {
      throw httpError(400, 'Parent invalide : cela créerait une boucle');
    }
    current = await Category.findById(current.parent).select('parent');
  }
}

// GET /api/categories?arbre=true
export const listCategories = handle(async (req, res) => {
  const [list, counts] = await Promise.all([
    Category.find({ actif: true }).sort('nom').lean(),
    Product.aggregate([
      { $match: { statut: 'PUBLIE' } },
      { $group: { _id: '$categorie', count: { $sum: 1 } } }
    ])
  ]);
  const countById = new Map(counts.map((c) => [String(c._id), c.count]));
  const enriched = list.map((c) => ({ ...c, nbProduits: countById.get(String(c._id)) || 0 }));
  res.json(req.query.arbre === 'true' ? buildTree(enriched) : enriched);
});

// GET /api/categories/:id
export const getCategory = handle(async (req, res) => {
  assertId(req.params.id);
  const category = await Category.findById(req.params.id).lean();
  if (!category || !category.actif) throw httpError(404, 'Catégorie introuvable');
  res.json(category);
});

// POST /api/categories (admin)
export const createCategory = handle(async (req, res) => {
  const { nom, description, parent, actif } = req.body;
  if (!nom?.trim()) throw httpError(400, 'Le nom est obligatoire');
  await assertValidParent(null, parent);
  const category = await Category.create({
    nom,
    description,
    parent: parent || null,
    actif,
    slug: slugify(nom)
  });
  res.status(201).json(category);
});

// PUT /api/categories/:id (admin)
export const updateCategory = handle(async (req, res) => {
  assertId(req.params.id);
  const category = await Category.findById(req.params.id);
  if (!category) throw httpError(404, 'Catégorie introuvable');

  const { nom, description, parent, actif } = req.body;
  if (parent !== undefined) {
    await assertValidParent(category._id, parent);
    category.parent = parent || null;
  }
  if (nom !== undefined) {
    category.nom = nom;
    category.slug = slugify(nom);
  }
  if (description !== undefined) category.description = description;
  if (actif !== undefined) category.actif = actif;

  await category.save();
  res.json(category);
});

// DELETE /api/categories/:id (admin)
export const deleteCategory = handle(async (req, res) => {
  assertId(req.params.id);
  const category = await Category.findById(req.params.id);
  if (!category) throw httpError(404, 'Catégorie introuvable');

  const [produits, enfants] = await Promise.all([
    Product.countDocuments({ categorie: category._id }),
    Category.countDocuments({ parent: category._id })
  ]);
  if (produits > 0) throw httpError(409, 'Suppression impossible : des produits utilisent cette catégorie');
  if (enfants > 0) throw httpError(409, 'Suppression impossible : la catégorie a des sous-catégories');

  await category.deleteOne();
  res.status(204).end();
});
