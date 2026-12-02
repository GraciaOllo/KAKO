import type { OrderStatus, PaymentMode } from "../types";

export function formatPrice(value: number): string {
  const digits = new Intl.NumberFormat("fr-FR").format(value).replace(/[\u202f\u00a0]/g, " ");
  return `${digits} F CFA`;
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("fr-FR", { day: "2-digit", month: "long", year: "numeric" });
}

export const CITIES = [
  "Yaoundé",
  "Douala",
  "Bafoussam",
  "Bamenda",
  "Garoua",
  "Maroua",
  "Ngaoundéré",
  "Bertoua",
  "Ebolowa",
  "Buea",
  "Kribi",
  "Limbé",
  "Autre",
];

export const PAYMENT_LABELS: Record<PaymentMode, string> = {
  OM: "Orange Money",
  MOMO: "MTN Mobile Money",
  VISA: "Carte Visa",
  ESPECES: "Espèces à la livraison",
};

export const STATUS_LABELS: Record<OrderStatus, string> = {
  EN_ATTENTE: "En attente",
  PAYEE: "Payée · Fonds sécurisés",
  EXPEDIEE: "Livrée par le vendeur · en attente de confirmation",
  CONFIRMEE_LIVRAISON: "Livraison confirmée · validation admin",
  TERMINEE: "Terminée · Paiement envoyé",
  ANNULEE: "Annulée · Remboursée",
};

export const STATUS_STYLES: Record<OrderStatus, string> = {
  EN_ATTENTE: "bg-gargoyle-gas/60 text-space-cadet",
  PAYEE: "bg-sky-100 text-sky-800",
  EXPEDIEE: "bg-indigo-100 text-indigo-800",
  CONFIRMEE_LIVRAISON: "bg-amber-100 text-amber-800",
  TERMINEE: "bg-emerald-100 text-emerald-800",
  ANNULEE: "bg-rose-100 text-rose-800",
};
