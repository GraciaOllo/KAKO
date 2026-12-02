# KAKO — marketplace C2C de seconde main

Projet E-Services · Groupe 6 · CIN3 — stack MERN (MongoDB, Express, React, Node).

## Lancer le projet

Prérequis : Node.js 20+ et MongoDB en local (ou une URI MongoDB Atlas).

### Backend (port 3000)

```bash
cd backend
npm install
cp .env.example .env        # puis adapter MONGO_URI et JWT_SECRET
npm run seed:categories     # catégories de départ
npm run seed:admin          # compte administrateur (ADMIN_EMAIL / ADMIN_PASSWORD du .env)
npm run seed:demo           # (optionnel) annonces de démonstration
npm run dev
```

### Frontend (port 5173)

```bash
cd frontend
npm install
cp .env.example .env        # VITE_API_URL=http://localhost:3000/api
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
| Historique des achats et ventes, suivi des statuts | `/commandes` |
| Tableau de bord, comptes, modération des annonces | `/admin` (rôle ADMIN) |

## Documentation de l'API

Voir `backend/docs/products-api.md` et `backend/docs/users-cart-orders-api.md`.

## Tests backend

```bash
cd backend
npm test
```
