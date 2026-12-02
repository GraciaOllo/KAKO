import Category from '../models/Category.js';
import Product from '../models/Product.js';
import { handle, httpError } from '../utils/handle.js';

const MAX_MESSAGE_LENGTH = 2000;
const RATE_WINDOW_MS = 60_000;
const RATE_LIMIT = 20;
const requestsByIp = new Map();

const ANSWERS = [
  {
    matches: /\b(bonjour|bonsoir|salut|hello|coucou)\b/,
    answer: 'Bonjour ! Je peux vous aider à utiliser KAKO : rechercher un article, publier une annonce, gérer vos favoris, discuter d’un prix ou comprendre les commandes.',
  },
  {
    matches: /\b(categorie|categories|rayon|type d.article)\b/,
    answer: async () => {
      const categories = await Category.find({ actif: true, parent: null }).sort('nom').select('nom').lean();
      return categories.length
        ? `Voici les catégories disponibles : ${categories.map(({ nom }) => nom).join(', ')}.`
        : 'Aucune catégorie n’est actuellement disponible. Réessayez plus tard.';
    },
  },
  {
    matches: /\b(article|articles|annonce|annonces|produit|produits)\b.*\b(disponible|disponibles|catalogue|voir|trouver|proposer)\b|\b(articles|produits) disponibles\b/,
    answer: async () => {
      const products = await Product.find({ statut: 'PUBLIE', quantite: { $gt: 0 } })
        .sort({ createdAt: -1 })
        .limit(5)
        .select('titre prix ville')
        .lean();
      if (!products.length) return 'Aucune annonce n’est actuellement disponible. Vous pouvez réessayer depuis le catalogue plus tard.';
      const amount = new Intl.NumberFormat('fr-FR');
      return `Quelques annonces actuellement publiées : ${products
        .map(({ titre, prix, ville }) => `${titre} (${amount.format(prix)} FCFA${ville ? `, ${ville}` : ''})`)
        .join('; ')}. Consultez le catalogue pour voir les photos et détails.`;
    },
  },
  {
    matches: /\b(annonce|vendre|publier|ajouter un article)\b/,
    answer: 'Pour publier un article, connectez-vous, choisissez « Vendre », sélectionnez une catégorie, ajoutez les informations et les photos, puis publiez l’annonce. Vous pourrez ensuite la gérer depuis « Mes annonces ».',
  },
  {
    matches: /\b(recherche|rechercher|chercher|trouver|catalogue)\b/,
    answer: 'Utilisez la barre de recherche en haut de page, puis validez votre recherche. Vous pouvez aussi filtrer le catalogue par catégorie, ville, état et prix.',
  },
  {
    matches: /\b(favoris|favori)\b/,
    answer: 'Ajoutez un article à vos favoris depuis sa fiche ou sa carte. La page « Mes favoris » vous permet de les retrouver ; ils sont séparés selon le compte utilisé sur cet appareil.',
  },
  {
    matches: /\b(paiement|payer|argent|remboursement|escrow|sequestre)\b/,
    answer: 'Les paiements affichés sur KAKO sont simulés : aucun argent réel n’est débité, transféré ou conservé. Le suivi des commandes indique les étapes prévues, mais il ne constitue pas un paiement réel.',
  },
  {
    matches: /\b(commande|panier|livraison|expedie|expedition)\b/,
    answer: 'Ajoutez les articles au panier pour préparer une commande. Retrouvez ensuite son suivi dans « Mes commandes ». Vérifiez toujours les informations de livraison affichées avant de confirmer.',
  },
  {
    matches: /\b(prix|negocier|negociation|discuter|vendeur|message|messagerie|offre)\b/,
    answer: 'Ouvrez la fiche d’un article et choisissez « Discuter du prix » pour échanger avec son vendeur et lui envoyer une proposition. Ne partagez jamais de code secret ni d’informations bancaires dans la conversation.',
  },
  {
    matches: /\b(securite|arnaque|fraude|mot de passe|code pin|otp)\b/,
    answer: 'Ne communiquez jamais votre mot de passe, code PIN, code OTP ou coordonnées bancaires dans un message. En cas de doute, interrompez l’échange et contactez l’équipe KAKO.',
  },
  {
    matches: /\b(compte|inscription|connecter|connexion|profil)\b/,
    answer: 'Vous pouvez créer un compte depuis « Inscription », puis vous connecter pour gérer votre profil, vos annonces, favoris, commandes et conversations.',
  },
];

function consumeRateLimit(ip) {
  const now = Date.now();
  const current = requestsByIp.get(ip);
  if (!current || now - current.startedAt >= RATE_WINDOW_MS) {
    requestsByIp.set(ip, { startedAt: now, count: 1 });
    if (requestsByIp.size > 10_000) {
      for (const [key, value] of requestsByIp) {
        if (now - value.startedAt >= RATE_WINDOW_MS) requestsByIp.delete(key);
      }
    }
    return true;
  }
  if (current.count >= RATE_LIMIT) return false;
  current.count += 1;
  return true;
}

function normalize(text) {
  return text.toLocaleLowerCase('fr').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

export const chat = handle(async (req, res) => {
  const message = req.body.message;
  if (typeof message !== 'string' || !message.trim() || message.length > MAX_MESSAGE_LENGTH) {
    throw httpError(400, 'Message invalide. Limite de 2 000 caractères.');
  }

  if (!consumeRateLimit(req.ip || req.socket.remoteAddress || 'unknown')) {
    throw httpError(429, 'Trop de messages envoyés. Réessayez dans une minute.');
  }

  const normalizedMessage = normalize(message.trim());
  const match = ANSWERS.find(({ matches }) => matches.test(normalizedMessage));
  const answer = match
    ? typeof match.answer === 'function'
      ? await match.answer()
      : match.answer
    : 'Je peux uniquement répondre aux questions sur KAKO, ses annonces et son fonctionnement. Essayez une question sur la recherche, la publication, les favoris, les commandes ou la négociation d’un prix.';

  res.json({ answer });
});
