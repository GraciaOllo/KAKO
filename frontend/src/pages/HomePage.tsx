import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Heart, SlidersHorizontal, X } from "lucide-react";
import { useLocation, useSearchParams } from "react-router-dom";
import CatalogFilters, { type CatalogDraft } from "../components/home/CatalogFilters";
import CategoryShowcase from "../components/home/CategoryShowcase";
import HeroSection from "../components/home/HeroSection";
import SellerCtaBanner from "../components/home/SellerCtaBanner";
import TrustStrip from "../components/home/TrustStrip";
import ProductCard from "../components/products/ProductCard";
import { Alert, primaryButton, secondaryButton } from "../components/ui";
import { useFavorites } from "../contexts/FavoritesContext";
import { CITIES } from "../lib/format";
import { errorMessage } from "../services/api/client";
import * as productService from "../services/productService";
import type { Category, Paginated, Product } from "../types";

const PAGE_SIZE = 50;

const HOME_SORT_OPTIONS: { value: string; label: string }[] = [
  { value: "-createdAt", label: "Trier : recommandés" },
  { value: "prix", label: "Trier : prix croissant" },
  { value: "-prix", label: "Trier : prix décroissant" },
  { value: "-vues", label: "Trier : populaires" },
];

const EMPTY_DRAFT: CatalogDraft = {
  q: "",
  categorie: "",
  prixMin: "",
  prixMax: "",
  etat: "",
  ville: "",
  sort: "-createdAt",
  favoris: false,
};

const readDraft = (params: URLSearchParams): CatalogDraft => ({
  q: params.get("q") ?? "",
  categorie: params.get("categorie") ?? "",
  prixMin: params.get("prixMin") ?? "",
  prixMax: params.get("prixMax") ?? "",
  etat: params.get("etat") ?? "",
  ville: params.get("ville") ?? "",
  sort: params.get("sort") ?? "-createdAt",
  favoris: params.get("favoris") === "1",
});

function ProductSkeletonGrid() {
  return (
    <div
      className="grid grid-cols-1 gap-4 min-[460px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 min-[1340px]:grid-cols-4"
      aria-hidden="true"
    >
      {Array.from({ length: 8 }).map((_, idx) => (
        <div
          key={idx}
          className="overflow-hidden rounded-2xl border border-space-cadet/10 bg-white"
        >
          <div className="aspect-[4/3] animate-pulse bg-alice-blue" />
          <div className="space-y-2.5 p-4">
            <div className="h-3 w-2/3 animate-pulse rounded bg-space-cadet/10" />
            <div className="h-4 w-5/6 animate-pulse rounded bg-space-cadet/10" />
            <div className="h-5 w-1/2 animate-pulse rounded bg-space-cadet/10" />
            <div className="mt-3 grid grid-cols-2 gap-2 pt-2">
              <div className="h-9 animate-pulse rounded-xl bg-space-cadet/10" />
              <div className="h-9 animate-pulse rounded-xl bg-space-cadet/10" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// Page d'accueil KAKO : Hero, réassurance, catégories, catalogue filtrable et appel vendeur
function HomePage() {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const { favorites, count: favoritesCount } = useFavorites();

  const [draft, setDraft] = useState<CatalogDraft>(() => readDraft(params));
  const [categories, setCategories] = useState<Category[]>([]);
  const [result, setResult] = useState<Paginated<Product> | null>(null);
  const [catalogTotal, setCatalogTotal] = useState<number | null>(null);
  const [minTechPrice, setMinTechPrice] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showFilters, setShowFilters] = useState(false);

  const cityToolbarRef = useRef<HTMLSelectElement>(null);

  const query = params.toString();
  const showingFavorites = params.get("favoris") === "1";

  // Synchronise le brouillon de filtres lorsque l'URL change (barre de recherche, pied de page, favoris)
  useEffect(() => {
    setDraft(readDraft(new URLSearchParams(query)));
  }, [query]);

  // Défilement fluide vers les ancres (#trouvailles, #categories)
  useEffect(() => {
    if (!location.hash) return;
    const target = document.getElementById(location.hash.slice(1));
    if (target) {
      requestAnimationFrame(() => {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
  }, [location.hash, query]);

  // Charge l'arbre des catégories (avec compteurs d'annonces)
  useEffect(() => {
    productService
      .listCategories(true)
      .then((cats) => {
        setCategories(cats);
        const sum = cats.reduce((acc, c) => acc + (c.nbProduits ?? 0), 0);
        if (sum > 0) setCatalogTotal(sum);
      })
      .catch(() => setCategories([]));
  }, []);

  // Charge le catalogue public depuis l'API
  useEffect(() => {
    if (showingFavorites) {
      setLoading(false);
      setError("");
      return;
    }

    let cancelled = false;
    const search = new URLSearchParams(query);
    const isUnfiltered = !["q", "categorie", "prixMin", "prixMax", "etat", "ville"].some((k) => search.get(k));

    setLoading(true);
    setError("");
    setResult(null);

    const filters = {
      q: search.get("q") ?? undefined,
      categorie: search.get("categorie") ?? undefined,
      prixMin: search.get("prixMin") ?? undefined,
      prixMax: search.get("prixMax") ?? undefined,
      etat: search.get("etat") ?? undefined,
      ville: search.get("ville") ?? undefined,
      sort: search.get("sort") ?? undefined,
      limit: PAGE_SIZE,
    };

    const loadCatalog = async () => {
      const firstPage = await productService.listProducts({ ...filters, page: 1 });
      if (cancelled) return;
      let allProducts = firstPage.data;
      setResult({ ...firstPage, data: allProducts });

      for (let currentPage = 2; currentPage <= firstPage.pages; currentPage += 1) {
        const nextPage = await productService.listProducts({ ...filters, page: currentPage });
        if (cancelled) return;
        const knownIds = new Set(allProducts.map((product) => product._id));
        allProducts = [...allProducts, ...nextPage.data.filter((product) => !knownIds.has(product._id))];
        setResult({ ...nextPage, data: allProducts });
      }

      if (isUnfiltered) {
        setCatalogTotal(firstPage.total);
        const techSlugs = new Set(["electronique", "telephones", "ordinateurs", "accessoires-electroniques", "audio-et-tv"]);
        const techPrices = allProducts
          .filter((p) => typeof p.categorie === "object" && techSlugs.has(p.categorie.slug) && p.prix > 0)
          .map((p) => p.prix);
        if (techPrices.length > 0) setMinTechPrice(Math.min(...techPrices));
      }
    };

    loadCatalog()
      .catch((err) => {
        if (!cancelled) setError(errorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [query, showingFavorites]);

  // Filtrage et tri locaux lorsque le mode « Favoris » est activé
  const filteredFavorites = useMemo(() => {
    if (!showingFavorites) return [];

    const q = draft.q.trim().toLowerCase();
    const min = draft.prixMin ? Number(draft.prixMin) : null;
    const max = draft.prixMax ? Number(draft.prixMax) : null;

    // Identifiants acceptés pour la catégorie (parent + enfants éventuels)
    const allowedCatIds = new Set<string>();
    if (draft.categorie) {
      allowedCatIds.add(draft.categorie);
      const root = categories.find((c) => c._id === draft.categorie);
      root?.enfants?.forEach((sub) => allowedCatIds.add(sub._id));
    }

    const list = favorites.filter((p) => {
      if (q && !`${p.titre} ${p.description}`.toLowerCase().includes(q)) return false;
      if (allowedCatIds.size > 0) {
        const catId = typeof p.categorie === "object" ? p.categorie._id : p.categorie;
        if (!allowedCatIds.has(catId)) return false;
      }
      if (draft.etat && p.etat !== draft.etat) return false;
      if (draft.ville && (p.ville ?? "").toLowerCase() !== draft.ville.toLowerCase()) return false;
      if (min !== null && !Number.isNaN(min) && p.prix < min) return false;
      if (max !== null && !Number.isNaN(max) && p.prix > max) return false;
      return true;
    });

    const sorted = [...list];
    if (draft.sort === "prix") sorted.sort((a, b) => a.prix - b.prix);
    else if (draft.sort === "-prix") sorted.sort((a, b) => b.prix - a.prix);
    else if (draft.sort === "-vues") sorted.sort((a, b) => b.vues - a.vues);
    else sorted.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    return sorted;
  }, [showingFavorites, favorites, draft, categories]);

  const apply = (next: CatalogDraft) => {
    const search = new URLSearchParams();
    if (next.q.trim()) search.set("q", next.q.trim());
    if (next.categorie.trim()) search.set("categorie", next.categorie.trim());
    if (next.prixMin.trim()) search.set("prixMin", next.prixMin.trim());
    if (next.prixMax.trim()) search.set("prixMax", next.prixMax.trim());
    if (next.etat.trim()) search.set("etat", next.etat.trim());
    if (next.ville.trim()) search.set("ville", next.ville.trim());
    if (next.sort && next.sort !== "-createdAt") search.set("sort", next.sort);
    if (next.favoris) search.set("favoris", "1");
    setParams(search);
  };

  const update = (patch: Partial<CatalogDraft>, applyNow = false) => {
    const next = { ...draft, ...patch };
    setDraft(next);
    if (applyNow) apply(next);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    apply(draft);
    setShowFilters(false);
  };

  const reset = () => {
    setDraft(EMPTY_DRAFT);
    setParams(new URLSearchParams());
    setShowFilters(false);
  };

  const scrollToCatalog = () => {
    document.getElementById("trouvailles")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleSelectCategory = (categoryId: string, scroll = false) => {
    update({ categorie: categoryId, favoris: false }, true);
    if (scroll) scrollToCatalog();
  };

  const handleFocusCity = () => {
    scrollToCatalog();
    window.setTimeout(() => cityToolbarRef.current?.focus(), 350);
  };

  const handleToggleFavorites = () => {
    update({ favoris: !draft.favoris }, true);
    scrollToCatalog();
  };

  const activeFilterCount = [
    draft.q,
    draft.categorie,
    draft.prixMin,
    draft.prixMax,
    draft.etat,
    draft.ville,
    draft.favoris ? "1" : "",
  ].filter(Boolean).length;

  const hasFilters = activeFilterCount > 0 || (draft.sort && draft.sort !== "-createdAt");

  const displayedProducts = showingFavorites ? filteredFavorites : (result?.data ?? []);
  const displayedTotal = showingFavorites ? filteredFavorites.length : result?.total;

  return (
    <div className="w-full bg-white">
      {/* 1. Section Hero */}
      <HeroSection
        categories={categories}
        minTechPrice={minTechPrice}
        onExplore={scrollToCatalog}
        onSelectCategory={(id) => handleSelectCategory(id, true)}
      />

      {/* 2. Bandeau de réassurance */}
      <TrustStrip
        favoritesCount={favoritesCount}
        showingFavorites={showingFavorites}
        onExplore={scrollToCatalog}
        onFilterCity={handleFocusCity}
        onToggleFavorites={handleToggleFavorites}
      />

      {/* 3. Explorer par catégorie */}
      <CategoryShowcase
        categories={categories}
        selectedId={draft.categorie}
        totalCount={catalogTotal}
        onSelect={(id) => handleSelectCategory(id, true)}
      />

      {/* 4. Catalogue : Les trouvailles du moment */}
      <section
        id="trouvailles"
        aria-live="polite"
        className="mx-auto w-full max-w-[1440px] px-4 pb-12 pt-2 sm:px-6 sm:pb-16 lg:px-10"
      >
        {/* En-tête de section */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-3">
              <span className="h-[2px] w-7 rounded-full bg-gargoyle-gas" aria-hidden="true" />
              <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-space-cadet/60 sm:text-xs">
                {showingFavorites ? "Votre sélection sauvegardée" : "Dénicher · Aimer · Adopter"}
              </p>
            </div>
            <h2 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-space-cadet sm:text-4xl">
              {showingFavorites ? "Vos favoris" : "Les trouvailles du moment"}
            </h2>
            <p className="mt-1.5 text-sm text-space-cadet/65 sm:text-base">
              {showingFavorites
                ? "Retrouvez les articles que vous avez mis de côté lors de votre visite."
                : "Des articles de seconde main sélectionnés pour inspirer vos prochaines trouvailles."}
            </p>
          </div>

          <button
            type="button"
            onClick={reset}
            className="shrink-0 cursor-pointer rounded-xl border border-space-cadet/15 bg-white px-4 py-2 text-sm font-semibold text-space-cadet transition hover:bg-alice-blue active:scale-[0.98]"
          >
            Voir tout
          </button>
        </div>

        {/* Barre de tri, ville rapide & compteur */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2 sm:flex-initial sm:gap-2.5">
            <button
              type="button"
              onClick={() => setShowFilters((v) => !v)}
              aria-expanded={showFilters}
              className={`${secondaryButton} shrink-0 lg:hidden`}
            >
              <SlidersHorizontal size={15} aria-hidden="true" />
              Filtres
              {activeFilterCount > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-gargoyle-gas px-1 text-[11px] font-bold text-space-cadet">
                  {activeFilterCount}
                </span>
              )}
            </button>

            <label className="sr-only" htmlFor="toolbar-sort">
              Trier les articles
            </label>
            <select
              id="toolbar-sort"
              value={draft.sort}
              onChange={(e) => update({ sort: e.target.value }, true)}
              className="min-w-0 max-w-full flex-1 cursor-pointer rounded-xl border border-space-cadet/15 bg-white px-3 py-2 text-sm font-medium text-space-cadet outline-none transition hover:border-space-cadet/30 focus:border-space-cadet focus:ring-2 focus:ring-gargoyle-gas sm:flex-none sm:px-3.5"
            >
              {HOME_SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>

            <label className="sr-only" htmlFor="toolbar-ville">
              Filtrer par ville
            </label>
            <select
              ref={cityToolbarRef}
              id="toolbar-ville"
              value={draft.ville}
              onChange={(e) => update({ ville: e.target.value }, true)}
              className="min-w-0 max-w-full flex-1 cursor-pointer rounded-xl border border-space-cadet/15 bg-white px-3 py-2 text-sm font-medium text-space-cadet outline-none transition hover:border-space-cadet/30 focus:border-space-cadet focus:ring-2 focus:ring-gargoyle-gas sm:flex-none sm:px-3.5"
            >
              <option value="">Toutes les villes</option>
              {CITIES.filter((c) => c !== "Autre").map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>

            {draft.q && (
              <button
                type="button"
                onClick={() => update({ q: "" }, true)}
                className="inline-flex max-w-full cursor-pointer items-center gap-1.5 rounded-xl bg-alice-blue px-3 py-2 text-xs font-semibold text-space-cadet transition hover:bg-space-cadet/10"
              >
                <span className="truncate">Recherche : « {draft.q} »</span>
                <X size={13} className="shrink-0" aria-hidden="true" />
              </button>
            )}

            {showingFavorites && (
              <button
                type="button"
                onClick={() => update({ favoris: false }, true)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
              >
                <Heart size={13} className="shrink-0 fill-rose-500 text-rose-500" aria-hidden="true" />
                Favoris uniquement
                <X size={13} className="shrink-0" aria-hidden="true" />
              </button>
            )}
          </div>

          <p className="shrink-0 text-sm font-medium text-space-cadet/55">
            {displayedTotal !== undefined ? `${displayedTotal} article(s)` : "Chargement…"}
          </p>
        </div>

        {/* Grille principale : colonne filtres + grille produits */}
        <div className="mt-6 grid items-start gap-5 lg:grid-cols-[232px_minmax(0,1fr)] lg:gap-6">
          <aside className={`min-w-0 ${showFilters ? "block" : "hidden"} lg:sticky lg:top-24 lg:block`}>
            <CatalogFilters
              draft={draft}
              categories={categories}
              hasFilters={Boolean(hasFilters)}
              onUpdate={update}
              onSubmit={handleSubmit}
              onReset={reset}
            />
          </aside>

          <div className="min-w-0 space-y-6">
            {error && <Alert kind="error">{error}</Alert>}

            {loading && !result && !showingFavorites && <ProductSkeletonGrid />}

            {!loading && !error && displayedProducts.length === 0 && (
              <div className="rounded-3xl border border-space-cadet/10 bg-alice-blue/40 px-6 py-14 text-center">
                <p className="font-display text-lg font-bold text-space-cadet">
                  {showingFavorites
                    ? "Aucun article dans vos favoris pour le moment."
                    : "Aucune annonce ne correspond à vos critères."}
                </p>
                <p className="mt-1.5 text-sm text-space-cadet/65">
                  {showingFavorites
                    ? "Cliquez sur le cœur d'une annonce pour la garder précieusement ici."
                    : "Essayez d'élargir vos filtres ou d'explorer toutes les catégories."}
                </p>
                <button type="button" onClick={reset} className={`${primaryButton} mt-5 cursor-pointer text-sm`}>
                  Explorer tous les articles
                </button>
              </div>
            )}

            {displayedProducts.length > 0 && (
              <div
                className={`grid grid-cols-1 gap-4 transition-opacity min-[460px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 min-[1340px]:grid-cols-4 ${
                  loading ? "opacity-60" : ""
                }`}
              >
                {displayedProducts.map((product) => (
                  <ProductCard key={product._id} product={product} />
                ))}
              </div>
            )}

            {loading && result && !showingFavorites && (
              <p className="text-center text-sm text-space-cadet/60" role="status">
                Chargement des autres articles du catalogue…
              </p>
            )}
          </div>
        </div>
      </section>

      {/* 5. Bannière CTA Vendeur */}
      <SellerCtaBanner />
    </div>
  );
}

export default HomePage;