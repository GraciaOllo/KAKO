import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import { Search, Trash2 } from "lucide-react";
import ProductImage from "../products/ProductImage";
import { Alert, Pagination, card, inputClass, primaryButton, secondaryButton } from "../ui";
import { formatPrice } from "../../lib/format";
import { PRODUCT_STATUS_LABELS, PRODUCT_STATUS_STYLES } from "../../lib/labels";
import { errorMessage } from "../../services/api/client";
import * as productService from "../../services/productService";
import type { Paginated, Product, ProductStatus } from "../../types";

// Modération : toutes les annonces, suspension avec motif, réactivation, suppression
function ModerationPanel() {
  const [search, setSearch] = useState("");
  const [q, setQ] = useState("");
  const [statut, setStatut] = useState<"" | ProductStatus>("");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<Paginated<Product> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    productService
      .adminListProducts({ q: q || undefined, statut: statut || undefined, page, limit: 10 })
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
  }, [q, statut, page, reloadKey]);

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

  const suspend = (product: Product) => {
    const motif = window.prompt(`Motif de la suspension de « ${product.titre} » :`);
    if (motif === null) return;
    if (!motif.trim()) {
      setError("Un motif est obligatoire pour suspendre une annonce");
      return;
    }
    void act(product._id, () => productService.moderateProduct(product._id, "SUSPENDU", motif.trim()));
  };

  const remove = (product: Product) => {
    if (window.confirm(`Supprimer définitivement « ${product.titre} » ?`)) {
      void act(product._id, () => productService.deleteProduct(product._id));
    }
  };

  const sellerName = (product: Product) => (typeof product.vendeur === "object" ? product.vendeur.nom : "—");

  return (
    <div className="space-y-4">
      <form onSubmit={handleSearch} className="flex flex-wrap gap-2" role="search">
        <label htmlFor="admin-product-search" className="sr-only">
          Rechercher une annonce
        </label>
        <input
          id="admin-product-search"
          type="search"
          className={`${inputClass} min-w-0 flex-1`}
          placeholder="Titre ou description"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <label htmlFor="admin-product-status" className="sr-only">
          Filtrer par statut
        </label>
        <select
          id="admin-product-status"
          className={`${inputClass} !w-auto`}
          value={statut}
          onChange={(e) => {
            setStatut(e.target.value as "" | ProductStatus);
            setPage(1);
          }}
        >
          <option value="">Tous les statuts</option>
          {(Object.keys(PRODUCT_STATUS_LABELS) as ProductStatus[]).map((s) => (
            <option key={s} value={s}>
              {PRODUCT_STATUS_LABELS[s]}
            </option>
          ))}
        </select>
        <button type="submit" className={primaryButton}>
          <Search size={16} aria-hidden="true" />
          Rechercher
        </button>
      </form>

      {error && <Alert kind="error">{error}</Alert>}
      {loading && !result && <p className="text-space-cadet/70">Chargement…</p>}
      {result && result.data.length === 0 && <p className={`${card} text-center text-space-cadet/70`}>Aucune annonce trouvée.</p>}

      {result?.data.map((product) => {
        const busy = busyId === product._id;
        return (
          <article key={product._id} className={`${card} !p-4 sm:!p-5`}>
            <div className="flex gap-4">
              <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-alice-blue">
                <ProductImage path={product.images[0]} alt="" className="h-full w-full" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h3 className="min-w-0 truncate font-semibold text-space-cadet">{product.titre}</h3>
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${PRODUCT_STATUS_STYLES[product.statut]}`}>
                    {PRODUCT_STATUS_LABELS[product.statut]}
                  </span>
                </div>
                <p className="text-sm text-space-cadet/70">
                  {formatPrice(product.prix)} · Vendeur : {sellerName(product)}
                </p>
                {product.statut === "SUSPENDU" && product.motifModeration && (
                  <p className="mt-1 text-sm text-rose-700">Motif : {product.motifModeration}</p>
                )}
              </div>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {(product.statut === "PUBLIE" || product.statut === "VENDU") && (
                <Link to={`/produits/${product._id}`} className={secondaryButton}>
                  Voir
                </Link>
              )}
              {product.statut === "PUBLIE" && (
                <button type="button" className={secondaryButton} disabled={busy} onClick={() => suspend(product)}>
                  Suspendre
                </button>
              )}
              {product.statut === "SUSPENDU" && (
                <button
                  type="button"
                  className={secondaryButton}
                  disabled={busy}
                  onClick={() => act(product._id, () => productService.moderateProduct(product._id, "PUBLIE"))}
                >
                  Réactiver
                </button>
              )}
              <button
                type="button"
                className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold text-rose-700 transition hover:bg-rose-50 disabled:opacity-60"
                disabled={busy}
                onClick={() => remove(product)}
              >
                <Trash2 size={14} aria-hidden="true" />
                Supprimer
              </button>
            </div>
          </article>
        );
      })}

      {result && <Pagination page={page} pages={result.pages} onChange={setPage} />}
    </div>
  );
}

export default ModerationPanel;
