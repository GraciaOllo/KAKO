import { useCallback, useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Alert, card, primaryButton, secondaryButton } from "../components/ui";
import { PAYMENT_LABELS, STATUS_LABELS, STATUS_STYLES, formatDate, formatPrice } from "../lib/format";
import { errorMessage, imageUrl } from "../services/api/client";
import * as orderService from "../services/orderService";
import type { Order, OrderStatus, Paginated, UserRef } from "../types";

type Tab = "achats" | "ventes";

// Prochaine étape que le vendeur peut déclencher
const NEXT_STEP: Partial<Record<OrderStatus, { statut: "EXPEDIEE"; label: string }>> = {
  PAYEE: { statut: "EXPEDIEE", label: "Marquer comme livrée" },
};

const CANCELLABLE: Record<Tab, OrderStatus[]> = {
  achats: ["EN_ATTENTE", "PAYEE"],
  ventes: ["EN_ATTENTE", "PAYEE"],
};

const userName = (ref: UserRef | string): string => (typeof ref === "string" ? "—" : ref.nom);

function OrdersPage() {
  const location = useLocation();
  const justOrdered = (location.state as { nouvelle?: boolean } | null)?.nouvelle === true;

  const [tab, setTab] = useState<Tab>("achats");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<Paginated<Order> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    const request = tab === "achats" ? orderService.getMyOrders({ page }) : orderService.getMySales({ page });
    request
      .then((data) => {
        if (!cancelled) setResult(data);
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
  }, [tab, page, reloadKey]);

  const changeTab = (next: Tab) => {
    setTab(next);
    setPage(1);
    setResult(null);
  };

  const act = async (id: string, action: () => Promise<unknown>) => {
    setError("");
    setBusyId(id);
    try {
      await action();
      reload();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="w-full space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-space-cadet">Mes commandes</h1>
        <div role="tablist" aria-label="Type de commandes" className="inline-flex rounded-xl bg-white p-1 shadow-sm">
          {(["achats", "ventes"] as const).map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={tab === t}
              onClick={() => changeTab(t)}
              className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                tab === t ? "bg-space-cadet text-white" : "text-space-cadet/70 hover:bg-alice-blue"
              }`}
            >
              {t === "achats" ? "Mes achats" : "Mes ventes"}
            </button>
          ))}
        </div>
      </div>

      {justOrdered && (
        <Alert kind="success">
          Commande enregistrée en mode simulation : aucun argent réel n’a été débité. Le vendeur indiquera la livraison, puis vous confirmerez la réception avant validation par l’administration.
        </Alert>
      )}
      {error && <Alert kind="error">{error}</Alert>}

      {loading && !result && <p className="text-space-cadet/70">Chargement…</p>}

      {result && result.data.length === 0 && (
        <section className={`${card} text-center`}>
          <p className="text-space-cadet/70">
            {tab === "achats" ? "Vous n'avez encore passé aucune commande." : "Aucune commande reçue pour le moment."}
          </p>
          {tab === "achats" && (
            <Link to="/" className={`${primaryButton} mt-4`}>
              Explorer les articles
            </Link>
          )}
        </section>
      )}

      {result?.data.map((order) => {
        const next = tab === "ventes" ? NEXT_STEP[order.statut] : undefined;
        const canCancel = CANCELLABLE[tab].includes(order.statut);
        const busy = busyId === order._id;
        return (
          <article key={order._id} className={card}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-semibold text-space-cadet">{order.reference}</p>
                <p className="text-sm text-space-cadet/70">
                  {formatDate(order.createdAt)} ·{" "}
                  {tab === "achats" ? `Vendeur : ${userName(order.vendeur)}` : `Acheteur : ${userName(order.acheteur)}`}
                </p>
              </div>
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${STATUS_STYLES[order.statut]}`}>
                {STATUS_LABELS[order.statut]}
              </span>
            </div>

            <ul className="mt-4 space-y-3">
              {order.items.map((item) => {
                const image = imageUrl(item.image);
                return (
                  <li key={item.produit} className="flex items-center gap-3">
                    <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-alice-blue">
                      {image && <img src={image} alt="" className="h-full w-full object-cover" />}
                    </div>
                    <p className="min-w-0 flex-1 truncate text-space-cadet">
                      {item.titre} <span className="text-space-cadet/60">× {item.quantite}</span>
                    </p>
                    <p className="text-sm font-medium text-space-cadet">{formatPrice(item.prix * item.quantite)}</p>
                  </li>
                );
              })}
            </ul>

            <div className="mt-4 flex flex-wrap items-end justify-between gap-3 border-t border-space-cadet/10 pt-4">
              <div className="text-sm text-space-cadet/70">
                <p>
                  Livraison : {order.adresseLivraison.adresse}, {order.adresseLivraison.ville}
                  {order.adresseLivraison.telephone ? ` · ${order.adresseLivraison.telephone}` : ""}
                </p>
                <p>Paiement : {PAYMENT_LABELS[order.modePaiement]}</p>
              </div>
              <p className="text-lg font-bold text-space-cadet">{formatPrice(order.total)}</p>
            </div>

            <div className="mt-4 rounded-xl bg-alice-blue/70 px-4 py-3 text-xs text-space-cadet/70">
              {order.paiement ? (
                <>
                  <p>
                    Référence de paiement simulé : <strong className="text-space-cadet">{order.paiement.reference}</strong>
                  </p>
                  {order.paiement.statut === "EN_SECURITE" && (
                    <p className="mt-1">
                      {order.statut === "EXPEDIEE"
                        ? "Le vendeur indique avoir livré. Confirmez la réception; l’administration vérifiera ensuite le versement simulé."
                        : "Paiement simulé : le vendeur doit livrer l’article avant votre confirmation de réception."}
                    </p>
                  )}
                  {order.paiement.statut === "LIBERATION_EN_COURS" && (
                    <p className="mt-1">Validation administrateur en cours; le crédit simulé du vendeur est en traitement.</p>
                  )}
                  {order.paiement.referenceDecaissement && (
                    <p className="mt-1">Référence du versement simulé : <strong>{order.paiement.referenceDecaissement}</strong></p>
                  )}
                  {order.paiement.referenceRemboursement && (
                    <p className="mt-1">Remboursement simulé : <strong>{order.paiement.referenceRemboursement}</strong></p>
                  )}
                </>
              ) : (
                <p>Ancienne commande : aucun détail de paiement simulé n’est enregistré.</p>
              )}
            </div>

            {(next || canCancel || (tab === "achats" && order.statut === "EXPEDIEE")) && (
              <div className="mt-4 flex flex-wrap gap-2">
                {tab === "achats" && order.statut === "EXPEDIEE" && (
                  <button
                    type="button"
                    className={primaryButton}
                    disabled={busy}
                    onClick={() => {
                      if (window.confirm("Confirmez-vous avoir reçu tous les articles dans l’état convenu ?")) {
                        void act(order._id, () => orderService.confirmDelivery(order._id));
                      }
                    }}
                  >
                    Confirmer la réception
                  </button>
                )}
                {next && (
                  <button
                    type="button"
                    className={primaryButton}
                    disabled={busy}
                    onClick={() => act(order._id, () => orderService.updateOrderStatus(order._id, next.statut))}
                  >
                    {next.label}
                  </button>
                )}
                {canCancel && (
                  <button
                    type="button"
                    className={secondaryButton}
                    disabled={busy}
                    onClick={() => {
                      if (window.confirm("Annuler cette commande ? Les articles seront remis en vente et les fonds simulés remboursés.")) {
                        void act(order._id, () => orderService.cancelOrder(order._id));
                      }
                    }}
                  >
                    Annuler la commande
                  </button>
                )}
              </div>
            )}
          </article>
        );
      })}

      {result && result.pages > 1 && (
        <div className="flex items-center justify-center gap-3">
          <button type="button" className={secondaryButton} disabled={page <= 1} onClick={() => setPage(page - 1)}>
            Précédent
          </button>
          <span className="text-sm text-space-cadet/70">
            Page {result.page} sur {result.pages}
          </span>
          <button
            type="button"
            className={secondaryButton}
            disabled={page >= result.pages}
            onClick={() => setPage(page + 1)}
          >
            Suivant
          </button>
        </div>
      )}
    </div>
  );
}

export default OrdersPage;
