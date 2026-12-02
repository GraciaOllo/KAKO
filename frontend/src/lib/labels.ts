import type { Condition, ProductStatus } from "../types";

export const CONDITION_LABELS: Record<Condition, string> = {
  NEUF: "Neuf",
  COMME_NEUF: "Comme neuf",
  BON: "Bon état",
  ACCEPTABLE: "État correct",
};

export const CONDITIONS = Object.keys(CONDITION_LABELS) as Condition[];

export const PRODUCT_STATUS_LABELS: Record<ProductStatus, string> = {
  BROUILLON: "Brouillon",
  PUBLIE: "En ligne",
  VENDU: "Vendu",
  SUSPENDU: "Suspendu",
};

export const PRODUCT_STATUS_STYLES: Record<ProductStatus, string> = {
  BROUILLON: "bg-slate-100 text-slate-700",
  PUBLIE: "bg-emerald-100 text-emerald-800",
  VENDU: "bg-indigo-100 text-indigo-800",
  SUSPENDU: "bg-rose-100 text-rose-800",
};

export const SORT_OPTIONS: { value: string; label: string }[] = [
  { value: "-createdAt", label: "Plus récentes" },
  { value: "prix", label: "Prix croissant" },
  { value: "-prix", label: "Prix décroissant" },
  { value: "-vues", label: "Les plus consultées" },
];
