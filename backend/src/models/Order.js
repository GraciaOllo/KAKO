import crypto from 'crypto';
import mongoose from 'mongoose';

export const ORDER_STATUTS = [
  'EN_ATTENTE',
  'PAYEE',
  'EXPEDIEE',
  'CONFIRMEE_LIVRAISON',
  'TERMINEE',
  'ANNULEE'
];
export const PAYMENT_MODES = ['OM', 'MOMO', 'VISA', 'ESPECES'];
export const ESCROW_STATUTS = ['AUCUN', 'EN_SECURITE', 'LIBERATION_EN_COURS', 'LIBERE', 'REMBOURSE'];

// Instantané du produit au moment de l'achat : l'historique reste exact même si l'annonce change ou disparaît
const orderItemSchema = new mongoose.Schema(
  {
    produit: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    titre: { type: String, required: true },
    image: String,
    prix: { type: Number, required: true, min: 0 },
    quantite: { type: Number, required: true, min: 1 }
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    reference: {
      type: String,
      unique: true,
      default: () => `KAKO-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`
    },
    acheteur: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    // Une commande = un vendeur (le panier est scindé par vendeur à la validation)
    vendeur: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    items: { type: [orderItemSchema], validate: [(v) => v.length > 0, 'Une commande doit contenir au moins un article'] },
    total: { type: Number, required: true, min: 0 },
    statut: { type: String, enum: ORDER_STATUTS, default: 'EN_ATTENTE', index: true },
    modePaiement: { type: String, enum: PAYMENT_MODES, required: true },
    paiement: {
      type: {
        reference: { type: String, required: true },
        statut: { type: String, enum: ESCROW_STATUTS, default: 'AUCUN' },
        montant: { type: Number, required: true, min: 0 },
        payeLe: Date,
        livraisonConfirmeLe: Date,
        libereLe: Date,
        rembourseLe: Date,
        referenceDecaissement: String,
        referenceRemboursement: String,
        commentaireAdmin: { type: String, trim: true, maxlength: 300 }
      },
      required: true
    },
    adresseLivraison: {
      ville: { type: String, required: true, trim: true },
      adresse: { type: String, required: true, trim: true },
      telephone: { type: String, trim: true }
    }
  },
  { timestamps: true }
);

orderSchema.index({ createdAt: -1 });

export default mongoose.models.Order || mongoose.model('Order', orderSchema);
