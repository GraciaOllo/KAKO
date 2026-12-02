import mongoose from 'mongoose';
import Product from '../models/Product.js';
import Report, { REPORT_REASONS, REPORT_STATUSES } from '../models/Report.js';
import { handle, httpError } from '../utils/handle.js';

const ADMIN_POPULATE = [
  { path: 'produit', select: 'titre prix statut vendeur' },
  { path: 'auteur', select: 'nom email' },
  { path: 'traitePar', select: 'nom' },
];

export const createReport = handle(async (req, res) => {
  const { produitId, motif, details } = req.body;
  if (!mongoose.isValidObjectId(produitId)) throw httpError(400, 'Identifiant d’annonce invalide');
  if (!REPORT_REASONS.includes(motif)) throw httpError(400, 'Veuillez sélectionner un motif de signalement valide');
  if (details !== undefined && (typeof details !== 'string' || details.trim().length > 1000)) {
    throw httpError(400, 'Les précisions ne peuvent pas dépasser 1 000 caractères');
  }

  const product = await Product.findOne({ _id: produitId, statut: { $in: ['PUBLIE', 'VENDU'] } });
  if (!product) throw httpError(404, 'Cette annonce n’est plus disponible');
  if (String(product.vendeur) === String(req.user._id)) {
    throw httpError(403, 'Vous ne pouvez pas signaler votre propre annonce');
  }

  const report = await Report.create({
    produit: product._id,
    auteur: req.user._id,
    motif,
    details: details?.trim() || undefined,
  });
  res.status(201).json({ message: 'Merci. Votre signalement a été transmis à la modération KAKO.' });
});

export const listReports = handle(async (req, res) => {
  const filter = {};
  if (req.query.statut) {
    if (!REPORT_STATUSES.includes(req.query.statut)) throw httpError(400, 'Statut de signalement invalide');
    filter.statut = req.query.statut;
  }
  const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 20, 1), 50);
  const [reports, total] = await Promise.all([
    Report.find(filter)
      .populate(ADMIN_POPULATE)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Report.countDocuments(filter),
  ]);
  res.json({ data: reports, total, page, pages: Math.ceil(total / limit) });
});

export const updateReportStatus = handle(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw httpError(400, 'Identifiant de signalement invalide');
  const { statut } = req.body;
  if (!REPORT_STATUSES.includes(statut)) throw httpError(400, 'Statut de signalement invalide');

  const report = await Report.findByIdAndUpdate(
    req.params.id,
    {
      $set: {
        statut,
        traitePar: req.user._id,
        traiteLe: new Date(),
      },
    },
    { returnDocument: 'after', runValidators: true },
  ).populate(ADMIN_POPULATE);
  if (!report) throw httpError(404, 'Signalement introuvable');
  res.json(report);
});
