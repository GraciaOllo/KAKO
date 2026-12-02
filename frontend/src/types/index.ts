export * from "./catalog";

export type Role = "USER" | "ADMIN";

export interface User {
  _id: string;
  nom: string;
  email: string;
  telephone?: string;
  ville?: string;
  role: Role;
  actif: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UserRef {
  _id: string;
  nom: string;
  ville?: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface RegisterPayload {
  email: string;
  nom: string;
  ville?: string;
  telephone?: string;
  motDePasse: string;
}

export interface LoginPayload {
  email: string;
  motDePasse: string;
}

export interface ProfilePayload {
  nom?: string;
  telephone?: string;
  ville?: string;
}

export interface Paginated<T> {
  data: T[];
  total: number;
  page: number;
  pages: number;
}

// ---------- Panier ----------

export interface CartProduct {
  _id: string;
  titre: string;
  prix: number;
  images: string[];
  statut: string;
  quantite: number;
  ville?: string;
  vendeur: string;
}

export interface CartLine {
  produit: CartProduct;
  quantite: number;
  sousTotal: number;
  disponible: boolean;
}

export interface Cart {
  items: CartLine[];
  total: number;
  nombreArticles: number;
  indisponibles: number;
}

// ---------- Commandes ----------

export type OrderStatus =
  | "EN_ATTENTE"
  | "PAYEE"
  | "EXPEDIEE"
  | "CONFIRMEE_LIVRAISON"
  | "TERMINEE"
  | "ANNULEE";
export type PaymentMode = "OM" | "MOMO" | "VISA" | "ESPECES";
export type EscrowStatus = "AUCUN" | "EN_SECURITE" | "LIBERATION_EN_COURS" | "LIBERE" | "REMBOURSE";

export interface PaymentEscrow {
  reference: string;
  statut: EscrowStatus;
  montant: number;
  payeLe?: string;
  livraisonConfirmeLe?: string;
  libereLe?: string;
  rembourseLe?: string;
  referenceDecaissement?: string;
  referenceRemboursement?: string;
  commentaireAdmin?: string;
}

export interface OrderItem {
  produit: string;
  titre: string;
  image?: string;
  prix: number;
  quantite: number;
}

export interface DeliveryAddress {
  ville: string;
  adresse: string;
  telephone?: string;
}

export interface Order {
  _id: string;
  reference: string;
  acheteur: UserRef | string;
  vendeur: UserRef | string;
  items: OrderItem[];
  total: number;
  statut: OrderStatus;
  modePaiement: PaymentMode;
  paiement?: PaymentEscrow;
  adresseLivraison: DeliveryAddress;
  createdAt: string;
}

export interface CreateOrdersPayload {
  adresseLivraison: DeliveryAddress;
  modePaiement: PaymentMode;
}
