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
  PAYEE: "Payée",
  EXPEDIEE: "Expédiée",
  LIVREE: "Livrée",
  ANNULEE: "Annulée",
};

export const STATUS_STYLES: Record<OrderStatus, string> = {
  EN_ATTENTE: "bg-gargoyle-gas/60 text-space-cadet",
  PAYEE: "bg-sky-100 text-sky-800",
  EXPEDIEE: "bg-indigo-100 text-indigo-800",
  LIVREE: "bg-emerald-100 text-emerald-800",
  ANNULEE: "bg-rose-100 text-rose-800",
};
