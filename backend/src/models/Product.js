import mongoose from 'mongoose';

export const ETATS = ['NEUF', 'COMME_NEUF', 'BON', 'ACCEPTABLE'];
export const STATUTS = ['BROUILLON', 'PUBLIE', 'VENDU', 'SUSPENDU'];
export const MAX_IMAGES = 6;

const productSchema = new mongoose.Schema(
  {
    titre: { type: String, required: [true, 'Le titre est obligatoire'], trim: true, minlength: 3, maxlength: 120 },
    slug: { type: String, unique: true, index: true },
    description: { type: String, required: [true, 'La description est obligatoire'], trim: true, maxlength: 2000 },
    prix: { type: Number, required: [true, 'Le prix est obligatoire'], min: [0, 'Le prix doit être positif'] },
    etat: { type: String, enum: ETATS, required: [true, "L'état de l'article est obligatoire"] },
    // Chemins publics des images, ex : /uploads/1700000000-ab12.jpg
    images: {
      type: [String],
      default: [],
      validate: [(v) => v.length <= MAX_IMAGES, `${MAX_IMAGES} images maximum`]
    },
    quantite: { type: Number, default: 1, min: 0 },
    ville: { type: String, trim: true, maxlength: 80 },
    statut: { type: String, enum: STATUTS, default: 'PUBLIE', index: true },
    vendeur: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    categorie: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true, index: true },
    vues: { type: Number, default: 0, min: 0 },
    // Motif renseigné par l'administrateur lors d'une suspension
    motifModeration: { type: String, trim: true, maxlength: 300 }
  },
  { timestamps: true }
);

productSchema.index({ categorie: 1, statut: 1, prix: 1 });
productSchema.index({ createdAt: -1 });

export default mongoose.models.Product || mongoose.model('Product', productSchema);
