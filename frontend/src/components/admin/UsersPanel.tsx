import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Search } from "lucide-react";
import { Alert, Pagination, card, inputClass, primaryButton, secondaryButton } from "../ui";
import { useAuth } from "../../contexts/AuthContext";
import { formatDate } from "../../lib/format";
import { errorMessage } from "../../services/api/client";
import * as adminService from "../../services/adminService";
import type { Paginated, Role, User } from "../../types";

// Gestion des comptes : recherche, changement de rôle, suspension / réactivation
function UsersPanel() {
  const { user: me } = useAuth();
  const [search, setSearch] = useState("");
  const [q, setQ] = useState("");
  const [role, setRole] = useState<"" | Role>("");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<Paginated<User> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    adminService
      .listUsers({ q: q || undefined, role: role || undefined, page, limit: 10 })
      .then((data) => {
        if (!cancelled) {
          setResult(data);
          setError("");
        }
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
  }, [q, role, page, reloadKey]);

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPage(1);
    setQ(search.trim());
  };

  const act = async (id: string, action: () => Promise<unknown>) => {
    setError("");
    setBusyId(id);
    try {
      await action();
      setReloadKey((k) => k + 1);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <form onSubmit={handleSearch} className="flex flex-wrap gap-2" role="search">
        <label htmlFor="admin-user-search" className="sr-only">
          Rechercher un utilisateur
        </label>
        <input
          id="admin-user-search"
          type="search"
          className={`${inputClass} min-w-0 flex-1`}
          placeholder="Nom ou adresse e-mail"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <label htmlFor="admin-user-role" className="sr-only">
          Filtrer par rôle
        </label>
        <select
          id="admin-user-role"
          className={`${inputClass} !w-auto`}
          value={role}
          onChange={(e) => {
            setRole(e.target.value as "" | Role);
            setPage(1);
          }}
        >
          <option value="">Tous les rôles</option>
          <option value="USER">Utilisateurs</option>
          <option value="ADMIN">Administrateurs</option>
        </select>
        <button type="submit" className={primaryButton}>
          <Search size={16} aria-hidden="true" />
          Rechercher
        </button>
      </form>

      {error && <Alert kind="error">{error}</Alert>}
      {loading && !result && <p className="text-space-cadet/70">Chargement…</p>}
      {result && result.data.length === 0 && <p className={`${card} text-center text-space-cadet/70`}>Aucun utilisateur trouvé.</p>}

      {result && result.data.length > 0 && (
        <div className={`${card} overflow-x-auto !p-0 sm:!p-0`}>
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-space-cadet/10 text-space-cadet/70">
              <tr>
                <th className="px-4 py-3 font-semibold">Utilisateur</th>
                <th className="px-4 py-3 font-semibold">Ville</th>
                <th className="px-4 py-3 font-semibold">Inscrit le</th>
                <th className="px-4 py-3 font-semibold">Rôle</th>
                <th className="px-4 py-3 font-semibold">Statut</th>
                <th className="px-4 py-3 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-space-cadet/10">
              {result.data.map((u) => {
                const isMe = u._id === me?._id;
                const busy = busyId === u._id;
                return (
                  <tr key={u._id}>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-space-cadet">{u.nom}</p>
                      <p className="text-xs text-space-cadet/60">{u.email}</p>
                    </td>
                    <td className="px-4 py-3 text-space-cadet/80">{u.ville || "—"}</td>
                    <td className="px-4 py-3 text-space-cadet/80">{formatDate(u.createdAt)}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          u.role === "ADMIN" ? "bg-gargoyle-gas text-space-cadet" : "bg-alice-blue text-space-cadet"
                        }`}
                      >
                        {u.role === "ADMIN" ? "Admin" : "Utilisateur"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          u.actif ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"
                        }`}
                      >
                        {u.actif ? "Actif" : "Suspendu"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {isMe ? (
                        <span className="text-xs text-space-cadet/60">Votre compte</span>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            className={secondaryButton}
                            disabled={busy}
                            onClick={() =>
                              act(u._id, () => adminService.setUserRole(u._id, u.role === "ADMIN" ? "USER" : "ADMIN"))
                            }
                          >
                            {u.role === "ADMIN" ? "Retirer admin" : "Passer admin"}
                          </button>
                          <button
                            type="button"
                            className={secondaryButton}
                            disabled={busy}
                            onClick={() => act(u._id, () => adminService.setUserActive(u._id, !u.actif))}
                          >
                            {u.actif ? "Suspendre" : "Réactiver"}
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {result && <Pagination page={page} pages={result.pages} onChange={setPage} />}
    </div>
  );
}

export default UsersPanel;
