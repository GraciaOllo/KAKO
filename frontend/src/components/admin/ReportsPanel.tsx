import { useEffect, useState } from "react";
import { AlertTriangle, ExternalLink } from "lucide-react";
import { Link } from "react-router-dom";
import { Alert, Pagination, card, primaryButton, secondaryButton } from "../ui";
import { formatDate, formatPrice } from "../../lib/format";
import { errorMessage } from "../../services/api/client";
import * as reportService from "../../services/reportService";
import type { FraudReport, ReportStatus } from "../../services/reportService";
import * as productService from "../../services/productService";
import type { Paginated } from "../../types";

const STATUS_LABELS: Record<ReportStatus, string> = {
  OUVERT: "À traiter",
  EXAMINE: "En cours d’examen",
  CLOTURE: "Clôturé",
};

function ReportsPanel() {
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<Paginated<FraudReport> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    reportService
      .listReports(page)
      .then((data) => {
        if (!cancelled) {
          setResult(data);
          setError("");
        }
      })
      .catch((requestError) => {
        if (!cancelled) setError(errorMessage(requestError));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [page, reloadKey]);

  const updateStatus = async (report: FraudReport, statut: ReportStatus) => {
    setBusyId(report._id);
    setError("");
    try {
      await reportService.updateReportStatus(report._id, statut);
      setReloadKey((current) => current + 1);
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setBusyId(null);
    }
  };

  const suspendProduct = async (report: FraudReport) => {
    if (!report.produit || !window.confirm(`Suspendre l’annonce « ${report.produit.titre} » pendant l’examen ?`)) return;
    setBusyId(report._id);
    setError("");
    try {
      if (report.produit.statut !== "SUSPENDU") {
        await productService.moderateProduct(
          report.produit._id,
          "SUSPENDU",
          `Signalement utilisateur : ${reportService.REPORT_REASONS[report.motif]}`,
        );
      }
      await reportService.updateReportStatus(report._id, "EXAMINE");
      setReloadKey((current) => current + 1);
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-xl font-bold text-space-cadet">Signalements d’annonces</h2>
        <p className="mt-1 text-sm text-space-cadet/65">
          Examinez les signalements envoyés par les utilisateurs et prenez les mesures nécessaires.
        </p>
      </div>
      {error && <Alert kind="error">{error}</Alert>}
      {loading && !result && <p className="text-space-cadet/70">Chargement des signalements…</p>}
      {result?.data.length === 0 && (
        <p className={`${card} text-center text-space-cadet/70`}>Aucun signalement pour le moment.</p>
      )}
      {result?.data.map((report) => {
        const busy = busyId === report._id;
        return (
          <article key={report._id} className={`${card} !p-4 sm:!p-5`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex min-w-0 items-start gap-3">
                <AlertTriangle size={20} className="mt-1 shrink-0 text-amber-700" aria-hidden="true" />
                <div className="min-w-0">
                  <h3 className="font-semibold text-space-cadet">
                    {report.produit?.titre ?? "Annonce supprimée ou indisponible"}
                  </h3>
                  {report.produit && (
                    <p className="mt-0.5 text-sm text-space-cadet/65">
                      {formatPrice(report.produit.prix)} · Statut annonce : {report.produit.statut}
                    </p>
                  )}
                  <p className="mt-2 text-sm text-space-cadet">
                    Motif : <strong>{reportService.REPORT_REASONS[report.motif]}</strong>
                  </p>
                  {report.details && <p className="mt-1 whitespace-pre-wrap text-sm text-space-cadet/75">{report.details}</p>}
                  <p className="mt-2 text-xs text-space-cadet/55">
                    Signalé le {formatDate(report.createdAt)} par {report.auteur?.nom ?? "Compte indisponible"}
                    {report.auteur?.email ? ` (${report.auteur.email})` : ""}
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-alice-blue px-3 py-1 text-xs font-semibold text-space-cadet">
                {STATUS_LABELS[report.statut]}
              </span>
            </div>

            <div className="mt-4 flex flex-wrap gap-2 border-t border-space-cadet/10 pt-3">
              {report.produit && (
                <Link to={`/produits/${report.produit._id}`} className={secondaryButton}>
                  <ExternalLink size={15} aria-hidden="true" /> Voir l’annonce
                </Link>
              )}
              {report.produit && report.produit.statut !== "SUSPENDU" && report.produit.statut !== "VENDU" && (
                <button type="button" className={secondaryButton} disabled={busy} onClick={() => void suspendProduct(report)}>
                  Suspendre et examiner
                </button>
              )}
              {report.statut === "OUVERT" && (
                <button type="button" className={primaryButton} disabled={busy} onClick={() => void updateStatus(report, "EXAMINE")}>
                  Marquer comme examiné
                </button>
              )}
              {report.statut !== "CLOTURE" && (
                <button type="button" className={secondaryButton} disabled={busy} onClick={() => void updateStatus(report, "CLOTURE")}>
                  Clôturer le signalement
                </button>
              )}
              {report.statut === "CLOTURE" && (
                <button type="button" className={secondaryButton} disabled={busy} onClick={() => void updateStatus(report, "OUVERT")}>
                  Rouvrir
                </button>
              )}
            </div>
          </article>
        );
      })}
      {result && result.pages > 1 && <Pagination page={page} pages={result.pages} onChange={setPage} />}
    </section>
  );
}

export default ReportsPanel;
