import mongoose from 'mongoose';
import Conversation from '../models/Conversation.js';
import Product from '../models/Product.js';
import { handle, httpError } from '../utils/handle.js';

const POPULATE = [
  { path: 'produit', select: 'titre prix images statut' },
  { path: 'acheteur', select: 'nom' },
  { path: 'vendeur', select: 'nom' },
  { path: 'messages.expediteur', select: 'nom' },
];

const sameId = (left, right) => String(left) === String(right);

function assertParticipant(conversation, user) {
  if (!sameId(conversation.acheteur._id ?? conversation.acheteur, user._id) &&
      !sameId(conversation.vendeur._id ?? conversation.vendeur, user._id)) {
    throw httpError(403, 'Vous ne participez pas à cette conversation');
  }
}

function validateId(id) {
  if (!mongoose.isValidObjectId(id)) throw httpError(400, 'Identifiant de conversation invalide');
}

function validateMessage(body) {
  const texte = typeof body.texte === 'string' ? body.texte.trim() : '';
  const propositionPrix = body.propositionPrix;

  if (texte.length > 2000) throw httpError(400, 'Le message ne peut pas dépasser 2 000 caractères');
  if (propositionPrix !== undefined &&
      (typeof propositionPrix !== 'number' || !Number.isFinite(propositionPrix) || propositionPrix <= 0)) {
    throw httpError(400, 'La proposition de prix doit être un montant positif');
  }
  if (!texte && propositionPrix === undefined) {
    throw httpError(400, 'Saisissez un message ou une proposition de prix');
  }

  return { texte, propositionPrix };
}

export const listConversations = handle(async (req, res) => {
  const conversations = await Conversation.find({
    $or: [{ acheteur: req.user._id }, { vendeur: req.user._id }],
  })
    .populate(POPULATE)
    .sort({ updatedAt: -1 })
    .lean();
  const result = conversations.map((conversation) => {
    const isBuyer = sameId(conversation.acheteur, req.user._id);
    const readAt = isBuyer ? conversation.lastReadAcheteur : conversation.lastReadVendeur;
    const unreadCount = conversation.messages.filter((message) =>
      !sameId(message.expediteur, req.user._id) &&
      (!readAt || new Date(message.createdAt) > new Date(readAt)),
    ).length;
    return { ...conversation, unreadCount };
  });
  res.json(result);
});

export const getConversation = handle(async (req, res) => {
  validateId(req.params.id);
  const conversation = await Conversation.findById(req.params.id);
  if (!conversation) throw httpError(404, 'Conversation introuvable');
  assertParticipant(conversation, req.user);
  const isBuyer = sameId(conversation.acheteur, req.user._id);
  const previousReadAt = isBuyer ? conversation.lastReadAcheteur : conversation.lastReadVendeur;
  const hasUnread = conversation.messages.some((message) =>
    !sameId(message.expediteur, req.user._id) &&
    (!previousReadAt || message.createdAt > previousReadAt),
  );
  if (hasUnread) {
    if (isBuyer) conversation.lastReadAcheteur = new Date();
    else conversation.lastReadVendeur = new Date();
    await conversation.save();
  }
  await conversation.populate(POPULATE);
  res.json(conversation);
});

export const startConversation = handle(async (req, res) => {
  const { produitId } = req.body;
  if (!mongoose.isValidObjectId(produitId)) throw httpError(400, 'Identifiant d’annonce invalide');

  const product = await Product.findOne({ _id: produitId, statut: 'PUBLIE' });
  if (!product) throw httpError(404, 'Cette annonce n’est plus disponible');
  if (sameId(product.vendeur, req.user._id)) throw httpError(403, 'Vous ne pouvez pas contacter votre propre annonce');

  let conversation = await Conversation.findOne({ produit: product._id, acheteur: req.user._id });
  if (!conversation) {
    try {
      conversation = await Conversation.create({
        produit: product._id,
        acheteur: req.user._id,
        vendeur: product.vendeur,
      });
    } catch (error) {
      if (error.code !== 11000) throw error;
      conversation = await Conversation.findOne({ produit: product._id, acheteur: req.user._id });
    }
  }

  res.status(200).json(await Conversation.findById(conversation._id).populate(POPULATE));
});

export const sendMessage = handle(async (req, res) => {
  validateId(req.params.id);
  const conversation = await Conversation.findById(req.params.id);
  if (!conversation) throw httpError(404, 'Conversation introuvable');
  assertParticipant(conversation, req.user);

  const { texte, propositionPrix } = validateMessage(req.body);
  conversation.messages.push({
    expediteur: req.user._id,
    texte,
    ...(propositionPrix === undefined ? {} : { propositionPrix }),
  });
  await conversation.save();
  await conversation.populate(POPULATE);
  res.status(201).json(conversation);
});
