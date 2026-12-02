import { useEffect, useState } from "react";
import { Alert, card, primaryButton, secondaryButton } from "../ui";
import { formatDate, formatPrice } from "../../lib/format";
import { errorMessage, imageUrl } from "../../services/api/client";
import * as adminService from "../../services/adminService";
import type { EscrowSummary } from "../../services/adminService";

function EscrowPanel() {
  const [summary, setSummary] = useState<EscrowSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    adminService
      .getEscrowSummary()
      .then((data) => {
        if (!cancelled) setSummary(data);
      })
      .catch((err) => {
        if (!cancelled) setError(errorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const act = async (id: string, action: () => Promise<unknown>) => {
    setError("");
    setBusyId(id);
    try {
      await action();
      setReloadKey((key) => key + 1);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  if (loading && !summary) return <p className="text-space-cadet/70">Chargement du séquestre…</p>;

  return (
    <div className="space-y-5">
      {error && <Alert kind="error">{error}</Alert>}

      {summary && (
        <div className="grid gap-4 sm:grid-cols-3">
          <div className={`${card} !p-5`}>
            <p className="text-sm text-space-cadet/70">Paiements simulés en attente</p>
            <p className="mt-1 text-2xl font-bold text-space-cadet">{formatPrice(summary.securise.montant)}</p>
            <p className="mt-1 text-xs text-space-cadet/60">{summary.securise.nombre} commande(s)</p>
          </div>
          <div className={`${card} !p-5`}>
            <p className="text-sm text-space-cadet/70">Portefeuilles crédités (simulation)</p>
            <p className="mt-1 text-2xl font-bold text-emerald-700">{formatPrice(summary.libere.montant)}</p>
            <p className="mt-1 text-xs text-space-cadet/60">{summary.libere.nombre} décaissement(s)</p>
          </div>
          <div className={`${card} !p-5`}>
            <p className="text-sm text-space-cadet/70">Paiements remboursés</p>
            <p className="mt-1 text-2xl font-bold text-rose-700">{formatPrice(summary.rembourse.montant)}</p>
            <p className="mt-1 text-xs text-space-cadet/60">{summary.rembourse.nombre} remboursement(s)</p>
          </div>
        </div>
      )}

      <section className={card}>
        <h2 className="text-lg font-bold text-space-cadet">Livraisons confirmées à valider</h2>
        <p className="mt-1 text-sm text-space-cadet/60">
          Après confirmation de réception par l’acheteur, validez le dossier pour créditer le portefeuille simulé du vendeur.
        </p>
        <p className="mt-2 text-xs text-amber-800">
          Aucun argent réel n’est détenu, envoyé ou retiré : cette action met uniquement à jour le solde virtuel KAKO.
        </p>

        {!loading && summary?.enAttente.length === 0 && (
          <p className="mt-5 rounded-xl bg-alice-blue px-4 py-5 text-center text-sm text-space-cadet/70">
            Aucun décaissement en attente.
          </p>
        )}

        <div className="mt-5 space-y-3">
          {summary?.enAttente.map((order) => {
            const acheteur = typeof order.acheteur === "string" ? "Acheteur" : order.acheteur.nom;
            const vendeur = typeof order.vendeur === "string" ? "Vendeur" : order.vendeur.nom;
            const paiement = order.paiement;
            if (!paiement) return null;
            const busy = busyId === order._id;
            return (
              <article key={order._id} className="rounded-2xl border border-space-cadet/10 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-space-cadet">{order.reference}</p>
                    <p className="mt-1 text-sm text-space-cadet/70">
                      {acheteur} → <strong>{vendeur}</strong> · Confirmation client : {paiement.livraisonConfirmeLe ? formatDate(paiement.livraisonConfirmeLe) : "—"}
                    </p>
                  </div>
                  <p className="text-lg font-bold text-space-cadet">{formatPrice(paiement.montant)}</p>
                </div>

                <ul className="mt-3 space-y-2 border-t border-space-cadet/10 pt-3">
                  {order.items.map((item) => {
                    const image = imageUrl(item.image);
                    return (
                      <li key={item.produit} className="flex items-center gap-3 text-sm">
                        <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-alice-blue">
                          {image && <img src={image} alt="" className="h-full w-full object-cover" />}
                        </div>
                        <span className="min-w-0 flex-1 truncate text-space-cadet">{item.titre} × {item.quantite}</span>
                        <span className="font-medium text-space-cadet">{formatPrice(item.prix * item.quantite)}</span>
                      </li>
                    );
                  })}
                </ul>

                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    className={primaryButton}
                    disabled={busy}
                    onClick={() => {
                      if (window.confirm("Confirmer le versement simulé ? Le portefeuille KAKO du vendeur sera crédité de ce montant.")) {
                        void act(order._id, () => adminService.releaseEscrow(order._id));
                      }
                    }}
                  >
                    Valider et créditer le portefeuille
                  </button>
                  <button
                    type="button"
                    className={secondaryButton}
                    disabled={busy}
                    onClick={() => {
                      if (window.confirm("Rembourser cette commande et remettre les articles en vente ?")) {
                        void act(order._id, () => adminService.refundEscrow(order._id));
                      }
                    }}
                  >
                    Rembourser
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}

export default EscrowPanel;
