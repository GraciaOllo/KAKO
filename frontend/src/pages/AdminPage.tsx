import { useState } from "react";
import ModerationPanel from "../components/admin/ModerationPanel";
import StatsPanel from "../components/admin/StatsPanel";
import UsersPanel from "../components/admin/UsersPanel";
import EscrowPanel from "../components/admin/EscrowPanel";
import ReportsPanel from "../components/admin/ReportsPanel";

type Tab = "apercu" | "utilisateurs" | "annonces" | "signalements" | "paiements";

const TABS: { id: Tab; label: string }[] = [
  { id: "apercu", label: "Vue d'ensemble" },
  { id: "utilisateurs", label: "Utilisateurs" },
  { id: "annonces", label: "Modération des annonces" },
  { id: "signalements", label: "Signalements" },
  { id: "paiements", label: "Paiements sécurisés" },
];

// Espace administrateur : statistiques, comptes et modération
function AdminPage() {
  const [tab, setTab] = useState<Tab>("apercu");

  return (
    <div className="w-full space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-space-cadet">Administration</h1>
        <div role="tablist" aria-label="Sections d'administration" className="inline-flex flex-wrap rounded-xl bg-white p-1 shadow-sm">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                tab === t.id ? "bg-space-cadet text-white" : "text-space-cadet/70 hover:bg-alice-blue"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === "apercu" && <StatsPanel />}
      {tab === "utilisateurs" && <UsersPanel />}
      {tab === "annonces" && <ModerationPanel />}
      {tab === "signalements" && <ReportsPanel />}
      {tab === "paiements" && <EscrowPanel />}
    </div>
  );
}

export default AdminPage;
