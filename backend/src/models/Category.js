import mongoose from 'mongoose';

const categorySchema = new mongoose.Schema(
  {
    nom: { type: String, required: [true, 'Le nom est obligatoire'], unique: true, trim: true, maxlength: 60 },
    slug: { type: String, required: true, unique: true, lowercase: true },
    description: { type: String, trim: true, maxlength: 300 },
    // Catégorie parente (null = catégorie racine) : permet « Électronique > Téléphones »
    parent: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', default: null, index: true },
    actif: { type: Boolean, default: true }
  },
  { timestamps: true }
);

export default mongoose.models.Category || mongoose.model('Category', categorySchema);
