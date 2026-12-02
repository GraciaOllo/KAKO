import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

export const ROLES = ['USER', 'ADMIN'];
export const MIN_PASSWORD_LENGTH = 6;

const walletTransactionSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['CREDIT_VENTE'], required: true },
    commande: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true },
    reference: { type: String, required: true },
    montant: { type: Number, required: true, min: 0 },
    libelle: { type: String, required: true, maxlength: 160 },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const userSchema = new mongoose.Schema(
  {
    nom: { type: String, required: [true, 'Le nom est obligatoire'], trim: true, minlength: 2, maxlength: 60 },
    email: {
      type: String,
      required: [true, "L'adresse e-mail est obligatoire"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Adresse e-mail invalide"]
    },
    // Toujours stocké haché (bcrypt) ; jamais renvoyé par défaut
    motDePasse: { type: String, required: true, select: false },
    telephone: { type: String, trim: true, maxlength: 20 },
    ville: { type: String, trim: true, maxlength: 80 },
    // Un même compte peut acheter et vendre : seul ADMIN est un rôle particulier
    role: { type: String, enum: ROLES, default: 'USER' },
    actif: { type: Boolean, default: true },
    portefeuille: {
      solde: { type: Number, default: 0, min: 0 },
      transactions: { type: [walletTransactionSchema], default: [] },
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (doc, ret) => {
        delete ret.motDePasse;
        delete ret.__v;
        return ret;
      }
    }
  }
);

userSchema.pre('save', async function () {
  if (this.isModified('motDePasse')) {
    this.motDePasse = await bcrypt.hash(this.motDePasse, 10);
  }
});

userSchema.methods.verifierMotDePasse = function (motDePasse) {
  return bcrypt.compare(motDePasse, this.motDePasse);
};

export default mongoose.models.User || mongoose.model('User', userSchema);
