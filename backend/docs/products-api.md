# API Produits et Catégories (Membre 6)

Base : `VITE_API_URL` (ex. `http://localhost:3001/api`). Les routes protégées demandent l'en-tête
`Authorization: Bearer <jeton>`. Erreurs : `{ "message": "..." }` avec les codes 400, 401, 403, 404, 409.

## Catégories

| Méthode | Route | Accès | Description |
|---|---|---|---|
| GET | `/categories` | Public | Liste des catégories actives. `?arbre=true` renvoie l'arbre (champ `enfants`) |
| GET | `/categories/:id` | Public | Détail d'une catégorie |
| POST | `/categories` | Admin | `{ nom, description?, parent? }` |
| PUT | `/categories/:id` | Admin | Modifier (`nom`, `description`, `parent`, `actif`) |
| DELETE | `/categories/:id` | Admin | 409 si la catégorie contient des produits ou des sous-catégories |

## Produits

| Méthode | Route | Accès | Description |
|---|---|---|---|
| GET | `/products` | Public | Catalogue (annonces PUBLIE), recherche, filtres, tri, pagination |
| GET | `/products/:id` | Public | Détail d'une annonce PUBLIE ou VENDU (incrémente `vues`) |
| POST | `/products` | Connecté | Publier une annonce (`multipart/form-data`) |
| GET | `/products/me` | Connecté | Mes annonces, tous statuts (`?statut=`, pagination) |
| GET | `/products/me/:id` | Propriétaire | Une de mes annonces (pour préremplir le formulaire de modification) |
| PATCH | `/products/:id` | Propriétaire | Modifier (`multipart/form-data`) |
| PATCH | `/products/:id/statut` | Propriétaire | `{ statut: 'BROUILLON' \| 'PUBLIE' \| 'VENDU' }` |
| DELETE | `/products/:id` | Propriétaire ou Admin | Supprime l'annonce et ses images (204) |
| GET | `/products/admin/all` | Admin | Toutes les annonces, tous statuts (`?statut=SUSPENDU`) |
| PATCH | `/products/:id/moderation` | Admin | `{ statut: 'SUSPENDU' \| 'PUBLIE', motif }` (motif obligatoire pour suspendre) |

### Publier / modifier (`multipart/form-data`)

Champs : `titre`, `description`, `prix`, `etat` (`NEUF`, `COMME_NEUF`, `BON`, `ACCEPTABLE`), `categorie` (id),
`quantite?`, `ville?`, `statut?` (`BROUILLON` ou `PUBLIE`, défaut `PUBLIE`) et `images` (jusqu'à 6 fichiers JPEG, PNG ou
WebP, 2 Mo maximum chacun). À la modification : `supprimerImages` (chemins à retirer, champ répétable) et `images`
(nouveaux fichiers à ajouter).

```ts
const form = new FormData();
form.append('titre', 'iPhone 11 64 Go');
form.append('description', 'Très bon état');
form.append('prix', '150000');
form.append('etat', 'BON');
form.append('categorie', categorieId);
files.forEach((f) => form.append('images', f));
await fetch(`${apiBaseUrl}/products`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: form });
```

Ne pas fixer `Content-Type` à la main avec `FormData` : le navigateur ajoute la bonne valeur.

### Recherche et filtres (`GET /products`)

| Paramètre | Exemple | Effet |
|---|---|---|
| `q` | `iphone` | Recherche partielle dans le titre et la description |
| `categorie` | `<id>` | Catégorie et ses sous-catégories |
| `prixMin`, `prixMax` | `50000`, `200000` | Fourchette de prix |
| `etat` | `NEUF,BON` | Un ou plusieurs états |
| `ville` | `Yaoundé` | Ville exacte (sans tenir compte de la casse) |
| `vendeur` | `<id>` | Annonces d'un vendeur |
| `sort` | `-createdAt`, `prix`, `-prix`, `vues`, `-vues` | Tri (défaut : plus récentes) |
| `page`, `limit` | `2`, `12` | Pagination (`limit` maximum 50) |

Réponse : `{ data: Product[], total, page, pages }`. Chaque produit contient `categorie` (`nom`, `slug`) et `vendeur`
(`nom`, `ville`). Les images sont des chemins relatifs (`/uploads/xxx.jpg`) : les afficher avec l'adresse du serveur
sans le préfixe `/api` (ex. `http://localhost:3001/uploads/xxx.jpg`).

## Branchement dans l'application (à faire par le backend utilisateurs / intégration)

Dans `app.js` (après `express.json()`), exposer le dossier d'images et monter les routes :

```js
import express from 'express';
import categoryRoutes from './routes/category.routes.js';
import productRoutes from './routes/product.routes.js';

app.use('/uploads', express.static(process.env.UPLOAD_DIR || 'uploads'));
app.use('/api/categories', categoryRoutes);
app.use('/api/products', productRoutes);
```

Prérequis : `import 'dotenv/config'` doit être le premier import de `server.js` (le dossier d'upload est lu depuis `.env`),
et `.gitignore` doit ignorer `backend/uploads/`. Variables utilisées : `MONGO_URI`, `UPLOAD_DIR` (optionnelle).

Initialiser les catégories : `node src/seed/seedCategories.js` (depuis `backend`, relançable sans doublons).
