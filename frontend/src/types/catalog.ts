import type { Paginated, Role, User, UserRef } from "./index";

export type ProductStatus = "BROUILLON" | "PUBLIE" | "VENDU" | "SUSPENDU";
export type Condition = "NEUF" | "COMME_NEUF" | "BON" | "ACCEPTABLE";

export interface Category {
  _id: string;
  nom: string;
  slug: string;
  description?: string;
  parent?: string | null;
  actif: boolean;
  nbProduits?: number;
  enfants?: Category[];
}

export interface CategoryRef {
  _id: string;
  nom: string;
  slug: string;
}

export interface Product {
  _id: string;
  titre: string;
  slug: string;
  description: string;
  prix: number;
  etat: Condition;
  images: string[];
  quantite: number;
  ville?: string;
  statut: ProductStatus;
  /** objet quand l'API renvoie le vendeur peuplé, identifiant sinon */
  vendeur: UserRef | string;
  categorie: CategoryRef | string;
  vues: number;
  motifModeration?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProductFilters {
  q?: string;
  categorie?: string;
  prixMin?: string;
  prixMax?: string;
  etat?: string;
  ville?: string;
  sort?: string;
  page?: number;
  limit?: number;
}

export interface AdminStats {
  utilisateurs: { total: number; actifs: number };
  produits: { total: number; parStatut: Partial<Record<ProductStatus, number>> };
  commandes: { total: number; parStatut: Record<string, number>; chiffreAffaires: number };
  escrow: {
    securise: { montant: number; nombre: number };
    libere: { montant: number; nombre: number };
    rembourse: { montant: number; nombre: number };
  };
}

export interface UserFilters {
  q?: string;
  role?: Role;
  page?: number;
  limit?: number;
}

export type AdminUsersResult = Paginated<User>;
