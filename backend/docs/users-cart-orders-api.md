# API Utilisateurs, Panier et Commandes

Base : `http://localhost:3000/api`. Routes protégées : en-tête `Authorization: Bearer <jeton>`.
Erreurs : `{ "message": "..." }` avec les codes 400 (données invalides), 401 (non connecté), 403 (interdit), 404, 409 (conflit).
Les routes Produits et Catégories sont décrites dans `products-api.md`.

## Authentification et profil

| Méthode | Route | Accès | Corps / réponse |
|---|---|---|---|
| POST | `/auth/register` | Public | `{ email, nom, ville?, telephone?, motDePasse }` (6 caractères minimum) -> 201 `{ token, user }` |
| POST | `/auth/login` | Public | `{ email, motDePasse }` -> `{ token, user }` |
| GET | `/auth/me` | Connecté | `{ user }` |
| PATCH | `/users/me` | Connecté | `{ nom?, telephone?, ville? }` -> `{ user }` |
| PATCH | `/users/me/password` | Connecté | `{ ancienMotDePasse, nouveauMotDePasse }` |

Un compte peut acheter et vendre : il n'y a que deux rôles, `USER` (défaut) et `ADMIN`. Le rôle ne peut pas être choisi à l'inscription.

## Administration des comptes (rôle ADMIN)

| Méthode | Route | Description |
|---|---|---|
| GET | `/users?q=&role=&actif=&page=&limit=` | Liste paginée `{ data, total, page, pages }` |
| PATCH | `/users/:id/role` | `{ role: 'USER' \| 'ADMIN' }` (pas sur soi-même) |
| PATCH | `/users/:id/actif` | `{ actif: true \| false }` : suspendre ou réactiver (pas sur soi-même) |

Créer le premier administrateur : renseigner `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NOM` dans `.env`, puis `npm run seed:admin`.

## Panier (connecté)

Toutes les réponses renvoient le panier complet :
`{ items: [{ produit, quantite, sousTotal, disponible }], total, nombreArticles, indisponibles }`.
Le total ne compte que les articles disponibles. Le stock n'est pas réservé par le panier, seulement par la commande.

| Méthode | Route | Corps | Règles |
|---|---|---|---|
| GET | `/cart` | | |
| POST | `/cart/items` | `{ produitId, quantite? }` | Annonce PUBLIE, pas la sienne, quantités fusionnées, limitées au stock (409 sinon) |
| PATCH | `/cart/items/:produitId` | `{ quantite }` | Entier >= 1, limité au stock |
| DELETE | `/cart/items/:produitId` | | 404 si l'article n'est pas dans le panier |
| DELETE | `/cart` | | Vide le panier |

## Commandes (connecté)

| Méthode | Route | Accès | Description |
|---|---|---|---|
| POST | `/orders` | Acheteur | `{ adresseLivraison: { ville, adresse, telephone? }, modePaiement: 'OM' \| 'MOMO' \| 'VISA' \| 'ESPECES' }` : valide le panier, réserve le stock, crée une commande par vendeur (201, tableau), vide le panier |
| GET | `/orders/me?statut=&page=&limit=` | Acheteur | Historique de mes achats |
| GET | `/orders/sales?statut=&page=&limit=` | Vendeur | Commandes reçues pour mes annonces |
| GET | `/orders/:id` | Acheteur, vendeur concerné ou admin | Détail |
| PATCH | `/orders/:id/statut` | Vendeur ou admin | `{ statut: 'PAYEE' \| 'EXPEDIEE' \| 'LIVREE' }`, dans cet ordre |
| PATCH | `/orders/:id/annuler` | Acheteur (EN_ATTENTE), vendeur (EN_ATTENTE ou PAYEE), admin | Annule et remet les articles en vente |

Statuts : `EN_ATTENTE` -> `PAYEE` -> `EXPEDIEE` -> `LIVREE`, ou `ANNULEE`.
Quand le stock d'une annonce tombe à 0, elle passe à `VENDU` ; une annulation la rouvre (`PUBLIE`).
Chaque commande garde un instantané du titre, du prix et de l'image au moment de l'achat.
Il n'y a pas de passerelle de paiement : le vendeur confirme la réception du paiement en passant la commande à `PAYEE`.

## Utilisation côté frontend

- `useAuth()` : `user`, `loading`, `login`, `register`, `logout`, `updateUser`.
- `useCart()` : `cart`, `count`, `addToCart(produitId, quantite?)`, `updateQuantity`, `removeItem`, `clear`, `refresh`.
  À appeler depuis la page détail d'un produit : si l'utilisateur n'est pas connecté, `addToCart` lève une `ApiError` de statut 401
  (rediriger alors vers `/connexion`).
- Services : `authService`, `cartService`, `orderService` (dans `src/services`), `apiFetch` pour les autres appels.
- Pages protégées : `/profil`, `/panier`, `/commandes` (redirection vers `/connexion` si non connecté).
