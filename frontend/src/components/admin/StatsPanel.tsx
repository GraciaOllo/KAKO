import { useEffect, useState } from "react";
import { Alert, card } from "../ui";
import { STATUS_LABELS, formatPrice } from "../../lib/format";
import { PRODUCT_STATUS_LABELS } from "../../lib/labels";
import { errorMessage } from "../../services/api/client";
import * as adminService from "../../services/adminService";
import type { AdminStats, OrderStatus, ProductStatus } from "../../types";

function StatCard({ label, value, detail }: { label: string; value: string | number; detail?: string }) {
  return (
    <div className={`${card} !p-5`}>
      <p className="text-sm text-space-cadet/70">{label}</p>
      <p className="mt-1 text-3xl font-bold text-space-cadet">{value}</p>
      {detail && <p className="mt-1 text-xs text-space-cadet/60">{detail}</p>}
    </div>
  );
}

function Breakdown({ title, rows }: { title: string; rows: { label: string; count: number }[] }) {
  return (
    <div className={`${card} !p-5`}>
      <h3 className="font-semibold text-space-cadet">{title}</h3>
      <ul className="mt-3 divide-y divide-space-cadet/10 text-sm">
        {rows.map((row) => (
          <li key={row.label} className="flex items-center justify-between py-2">
            <span className="text-space-cadet/80">{row.label}</span>
            <span className="font-semibold text-space-cadet">{row.count}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// Tableau de bord : chiffres clés de la plateforme
function StatsPanel() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    adminService
      .getStats()
      .then((data) => {
        if (!cancelled) setStats(data);
      })
      .catch((err) => {
        if (!cancelled) setError(errorMessage(err));
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (error) return <Alert kind="error">{error}</Alert>;
  if (!stats) return <p className="text-space-cadet/70">Chargement des statistiques…</p>;

  const productRows = (Object.keys(PRODUCT_STATUS_LABELS) as ProductStatus[]).map((s) => ({
    label: PRODUCT_STATUS_LABELS[s],
    count: stats.produits.parStatut[s] ?? 0,
  }));
  const orderRows = (Object.keys(STATUS_LABELS) as OrderStatus[]).map((s) => ({
    label: STATUS_LABELS[s],
    count: stats.commandes.parStatut[s] ?? 0,
  }));

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Utilisateurs"
          value={stats.utilisateurs.total}
          detail={`${stats.utilisateurs.actifs} compte(s) actif(s)`}
        />
        <StatCard label="Annonces" value={stats.produits.total} />
        <StatCard label="Commandes" value={stats.commandes.total} />
        <StatCard label="Chiffre d'affaires" value={formatPrice(stats.commandes.chiffreAffaires)} detail="Hors commandes annulées" />
        <StatCard
          label="Fonds en sécurité"
          value={formatPrice(stats.escrow.securise.montant)}
          detail={`${stats.escrow.securise.nombre} commande(s) en attente de validation`}
        />
        <StatCard
          label="Paiements libérés"
          value={formatPrice(stats.escrow.libere.montant)}
          detail={`${stats.escrow.libere.nombre} décaissement(s) simulé(s)`}
        />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Breakdown title="Annonces par statut" rows={productRows} />
        <Breakdown title="Commandes par statut" rows={orderRows} />
      </div>
    </div>
  );
}

export default StatsPanel;
