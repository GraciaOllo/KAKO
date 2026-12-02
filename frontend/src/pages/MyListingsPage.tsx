import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Pencil, Plus, Trash2 } from "lucide-react";
import ProductImage from "../components/products/ProductImage";
import { Alert, Pagination, card, primaryButton, secondaryButton } from "../components/ui";
import { formatPrice } from "../lib/format";
import { PRODUCT_STATUS_LABELS, PRODUCT_STATUS_STYLES } from "../lib/labels";
import { errorMessage } from "../services/api/client";
import * as productService from "../services/productService";
import type { Paginated, Product, ProductStatus } from "../types";

type StatusFilter = "" | ProductStatus;

const FILTERS: { value: StatusFilter; label: string }[] = [
  { value: "", label: "Toutes" },
  { value: "PUBLIE", label: "En ligne" },
  { value: "BROUILLON", label: "Brouillons" },
  { value: "VENDU", label: "Vendues" },
  { value: "SUSPENDU", label: "Suspendues" },
];

// Espace vendeur : liste et gestion de mes annonces (publier, retirer, vendre, modifier, supprimer)
function MyListingsPage() {
  const [filter, setFilter] = useState<StatusFilter>("");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<Paginated<Product> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    productService
      .getMyProducts({ statut: filter || undefined, page, limit: 10 })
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
  }, [filter, page, reloadKey]);

  const reload = () => setReloadKey((k) => k + 1);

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

  const changeFilter = (next: StatusFilter) => {
    setFilter(next);
    setPage(1);
    setResult(null);
  };

  const remove = (product: Product) => {
    if (window.confirm(`Supprimer définitivement « ${product.titre} » ?`)) {
      void act(product._id, () => productService.deleteProduct(product._id));
    }
  };

  return (
    <div className="w-full space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-space-cadet">Mes annonces</h1>
        <Link to="/vendre" className={primaryButton}>
          <Plus size={18} aria-hidden="true" />
          Publier une annonce
        </Link>
      </div>

      <div role="tablist" aria-label="Filtrer par statut" className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.value || "all"}
            type="button"
            role="tab"
            aria-selected={filter === f.value}
            onClick={() => changeFilter(f.value)}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
              filter === f.value ? "bg-space-cadet text-white" : "bg-white text-space-cadet/70 hover:bg-white/60"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {error && <Alert kind="error">{error}</Alert>}
      {loading && !result && <p className="text-space-cadet/70">Chargement…</p>}

      {result && result.data.length === 0 && (
        <section className={`${card} text-center`}>
          <p className="text-space-cadet/70">
            {filter ? "Aucune annonce dans cette catégorie." : "Vous n'avez encore publié aucune annonce."}
          </p>
          {!filter && (
            <Link to="/vendre" className={`${primaryButton} mt-4`}>
              Publier ma première annonce
            </Link>
          )}
        </section>
      )}

      {result?.data.map((product) => {
        const busy = busyId === product._id;
        const editable = product.statut === "BROUILLON" || product.statut === "PUBLIE";
        return (
          <article key={product._id} className={`${card} !p-4 sm:!p-5`}>
            <div className="flex gap-4">
              <div className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-alice-blue">
                <ProductImage path={product.images[0]} alt="" className="h-full w-full" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h2 className="min-w-0 truncate font-semibold text-space-cadet">{product.titre}</h2>
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${PRODUCT_STATUS_STYLES[product.statut]}`}>
                    {PRODUCT_STATUS_LABELS[product.statut]}
                  </span>
                </div>
                <p className="mt-1 font-bold text-space-cadet">{formatPrice(product.prix)}</p>
                <p className="text-sm text-space-cadet/70">
                  Stock : {product.quantite} · {product.vues} vue{product.vues > 1 ? "s" : ""}
                </p>
                {product.statut === "SUSPENDU" && product.motifModeration && (
                  <p className="mt-1 text-sm font-medium text-rose-700">Motif de suspension : {product.motifModeration}</p>
                )}
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {product.statut !== "SUSPENDU" && (
                <Link to={`/produits/${product._id}`} className={secondaryButton}>
                  Voir
                </Link>
              )}
              {editable && (
                <Link to={`/mes-annonces/${product._id}/modifier`} className={secondaryButton}>
                  <Pencil size={14} aria-hidden="true" />
                  Modifier
                </Link>
              )}
              {product.statut === "BROUILLON" && (
                <button
                  type="button"
                  className={secondaryButton}
                  disabled={busy}
                  onClick={() => act(product._id, () => productService.changeProductStatus(product._id, "PUBLIE"))}
                >
                  Publier
                </button>
              )}
              {product.statut === "PUBLIE" && (
                <>
                  <button
                    type="button"
                    className={secondaryButton}
                    disabled={busy}
                    onClick={() => act(product._id, () => productService.changeProductStatus(product._id, "BROUILLON"))}
                  >
                    Retirer de la vente
                  </button>
                  <button
                    type="button"
                    className={secondaryButton}
                    disabled={busy}
                    onClick={() => act(product._id, () => productService.changeProductStatus(product._id, "VENDU"))}
                  >
                    Marquer comme vendue
                  </button>
                </>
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

export default MyListingsPage;
