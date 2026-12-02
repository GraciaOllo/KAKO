import { apiFetch } from "./api/client";
import type { Paginated } from "../types";

export const REPORT_REASONS = {
  FAUSSE_ANNONCE: "Annonce fausse ou article inexistant",
  PRIX_SUSPECT: "Prix ou offre suspecte",
  PAIEMENT_HORS_PLATEFORME: "Demande de paiement hors plateforme",
  CONTENU_INTERDIT: "Contenu interdit ou inapproprié",
  VENDEUR_SUSPECT: "Comportement suspect du vendeur",
  AUTRE: "Autre motif",
} as const;

export type ReportReason = keyof typeof REPORT_REASONS;
export type ReportStatus = "OUVERT" | "EXAMINE" | "CLOTURE";

export interface FraudReport {
  _id: string;
  produit: {
    _id: string;
    titre: string;
    prix: number;
    statut: string;
    vendeur: string;
  } | null;
  auteur: { _id: string; nom: string; email: string } | null;
  motif: ReportReason;
  details?: string;
  statut: ReportStatus;
  traitePar?: { _id: string; nom: string } | null;
  traiteLe?: string;
  createdAt: string;
}

export const createReport = (produitId: string, motif: ReportReason, details: string) =>
  apiFetch<{ message: string }>("/reports", {
    method: "POST",
    body: { produitId, motif, details },
  });

export const listReports = (page = 1) =>
  apiFetch<Paginated<FraudReport>>(`/admin/reports?page=${page}&limit=20`);

export const updateReportStatus = (id: string, statut: ReportStatus) =>
  apiFetch<FraudReport>(`/admin/reports/${id}`, { method: "PATCH", body: { statut } });
