import { apiFetch } from "./api/client";

export interface WalletTransaction {
  type: "CREDIT_VENTE";
  commande: string;
  reference: string;
  montant: number;
  libelle: string;
  createdAt: string;
}

export interface Wallet {
  solde: number;
  transactions: WalletTransaction[];
  simulation: true;
}

export const getMyWallet = () => apiFetch<Wallet>("/users/me/wallet");
