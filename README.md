# KAKO — marketplace C2C de seconde main

Projet E-Services · Groupe 6 · CIN3 — stack MERN (MongoDB, Express, React, Node).

## Lancer le projet

Prérequis : Node.js 20+ et MongoDB en local (ou une URI MongoDB Atlas).

### Backend (port 3001)

```bash
cd backend
npm install
cp .env.example .env        # adapter MONGO_URI et JWT_SECRET
npm run seed:categories     # catégories de départ
npm run seed:admin          # compte administrateur (ADMIN_EMAIL / ADMIN_PASSWORD du .env)
npm run seed:demo           # (optionnel) annonces de démonstration
npm run dev
```

### Frontend (port 5173)

```bash
cd frontend
npm install
cp .env.example .env        # VITE_API_URL=http://localhost:3001/api
npm run dev
```

## Fonctionnalités

| Fonctionnalité | Page |
|---|---|
| Catalogue public, recherche, filtres, tri, pagination | `/` |
| Détail d'une annonce, ajout au panier | `/produits/:id` |
| Inscription, connexion, profil | `/inscription`, `/connexion`, `/profil` |
| Publier / modifier une annonce (photos) | `/vendre`, `/mes-annonces/:id/modifier` |
| Gérer mes annonces (publier, retirer, vendre, supprimer) | `/mes-annonces` |
| Panier et validation de commande | `/panier` |
| Historique des achats et ventes, livraison et confirmation de réception | `/commandes` |
| Portefeuille virtuel et crédits de vente simulés | `/profil` |
| Conversations acheteur-vendeur, propositions de prix et notifications de non-lus | `/messages` |
| Signalement d’annonces suspectes avec motifs prédéfinis | Fiche d’annonce |
| Tableau de bord, comptes, modération et traitement des signalements | `/admin` (rôle ADMIN) |
| Assistant KAKO sans IA, limité aux réponses documentées | Widget en bas à droite |
| Contact de l’équipe KAKO sur WhatsApp | Pied de page |

## Documentation de l'API

Voir `backend/docs/products-api.md` et `backend/docs/users-cart-orders-api.md`.

### Assistant et conversations

L’assistant répond à partir de règles et d’informations KAKO définies dans le backend. Il ne fait
appel à aucun modèle d’IA et refuse les questions hors périmètre. La messagerie acheteur-vendeur
nécessite un compte connecté ; les conversations sont enregistrées et actualisées automatiquement.
Les propositions de prix servent à la négociation et ne modifient pas automatiquement le prix de
l’annonce ou celui d’une commande.

### Commandes et portefeuille simulés

Une commande réserve seulement la quantité achetée; une annonce reste publiée tant que son stock
n'est pas épuisé. Le vendeur déclare la livraison, l'acheteur confirme la réception, puis un
administrateur valide le dossier pour créditer le portefeuille virtuel du vendeur. Les paiements
et soldes affichés sont entièrement simulés : aucune somme réelle n'est débitée, détenue ou envoyée.

## Tests backend

```bash
cd backend
npm test
```
