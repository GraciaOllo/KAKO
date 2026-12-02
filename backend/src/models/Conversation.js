import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema(
  {
    expediteur: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    texte: { type: String, trim: true, maxlength: 2000, default: '' },
    propositionPrix: { type: Number, min: 1 },
  },
  { timestamps: true },
);

const conversationSchema = new mongoose.Schema(
  {
    produit: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    acheteur: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    vendeur: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    lastReadAcheteur: Date,
    lastReadVendeur: Date,
    messages: { type: [messageSchema], default: [] },
  },
  { timestamps: true },
);

conversationSchema.index({ produit: 1, acheteur: 1 }, { unique: true });
conversationSchema.index({ acheteur: 1, updatedAt: -1 });
conversationSchema.index({ vendeur: 1, updatedAt: -1 });

export default mongoose.models.Conversation || mongoose.model('Conversation', conversationSchema);
