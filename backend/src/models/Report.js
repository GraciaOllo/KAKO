import mongoose from 'mongoose';

export const REPORT_REASONS = [
  'FAUSSE_ANNONCE',
  'PRIX_SUSPECT',
  'PAIEMENT_HORS_PLATEFORME',
  'CONTENU_INTERDIT',
  'VENDEUR_SUSPECT',
  'AUTRE',
];
export const REPORT_STATUSES = ['OUVERT', 'EXAMINE', 'CLOTURE'];

const reportSchema = new mongoose.Schema(
  {
    produit: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
    auteur: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    motif: { type: String, enum: REPORT_REASONS, required: true },
    details: { type: String, trim: true, maxlength: 1000 },
    statut: { type: String, enum: REPORT_STATUSES, default: 'OUVERT', index: true },
    traitePar: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    traiteLe: Date,
  },
  { timestamps: true },
);

reportSchema.index({ produit: 1, auteur: 1 }, { unique: true });

export default mongoose.models.Report || mongoose.model('Report', reportSchema);
