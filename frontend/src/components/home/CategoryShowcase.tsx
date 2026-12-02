import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { categoryEmoji } from "../../lib/visuals";
import type { Category } from "../../types";

interface CategoryShowcaseProps {
  categories: Category[];
  selectedId: string;
  totalCount: number | null;
  onSelect: (categoryId: string) => void;
}

const TILE_PASTELS = [
  "bg-[#fdf2d5]",
  "bg-[#fae4ec]",
  "bg-[#dff3e8]",
  "bg-[#ece7fb]",
  "bg-[#fbe9e0]",
  "bg-[#e4effc]",
];

function formatArticlesCount(count?: number | null): string {
  if (count === null || count === undefined) return "Voir";
  return `${count} article${count > 1 ? "s" : ""}`;
}

function CategoryShowcase({ categories, selectedId, totalCount, onSelect }: CategoryShowcaseProps) {
  const [expanded, setExpanded] = useState(false);

  const visibleCategories = expanded ? categories : categories.slice(0, 5);
  const hasMore = categories.length > 5;

  // Vérifie si une catégorie racine ou l'un de ses enfants est sélectionné
  const isCategorySelected = (cat: Category) =>
    selectedId === cat._id || Boolean(cat.enfants?.some((sub) => sub._id === selectedId));

  const computedTotal =
    totalCount ??
    (categories.length > 0 ? categories.reduce((sum, cat) => sum + (cat.nbProduits ?? 0), 0) : null);

  return (
    <section id="categories" className="mx-auto w-full max-w-[1440px] px-4 py-12 sm:px-6 sm:py-16 lg:px-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-3">
            <span className="h-[2px] w-7 rounded-full bg-gargoyle-gas" aria-hidden="true" />
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-space-cadet/60 sm:text-xs">
              À chacun sa trouvaille
            </p>
          </div>
          <h2 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-space-cadet sm:text-4xl">
            Explorer par catégorie
          </h2>
          <p className="mt-1.5 text-sm text-space-cadet/65 sm:text-base">
            Le prochain coup de cœur est peut-être juste ici.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (hasMore) setExpanded((v) => !v);
            else onSelect("");
          }}
          className="inline-flex shrink-0 cursor-pointer items-center gap-1 text-sm font-semibold text-indigo-soft transition hover:text-space-cadet"
        >
          {hasMore && expanded ? "Réduire les catégories" : "Toutes les catégories"}
          <ArrowUpRight size={15} aria-hidden="true" />
        </button>
      </div>

      <div className="mt-7 grid grid-cols-2 gap-3 sm:mt-8 sm:grid-cols-3 sm:gap-3.5 lg:grid-cols-6 lg:gap-4">
        {/* Carte « Tout » */}
        <button
          type="button"
          onClick={() => onSelect("")}
          aria-pressed={selectedId === ""}
          className={`group flex min-w-0 w-full cursor-pointer flex-col items-center justify-center rounded-2xl border px-3 py-5 text-center transition duration-200 hover:-translate-y-0.5 hover:shadow-md sm:px-4 sm:py-6 ${
            selectedId === ""
              ? "border-[#b6d3f2] bg-alice-blue shadow-sm"
              : "border-space-cadet/10 bg-white hover:border-space-cadet/25"
          }`}
        >
          <span
            aria-hidden="true"
            className="flex h-12 w-12 items-center justify-center rounded-2xl text-2xl transition duration-200 group-hover:scale-110 sm:h-14 sm:w-14 sm:text-3xl"
          >
            ✨
          </span>
          <span className="mt-2.5 w-full truncate font-display text-sm font-bold text-space-cadet sm:mt-3">Tout</span>
          <span className="mt-1 text-xs text-space-cadet/55">{formatArticlesCount(computedTotal)}</span>
        </button>

        {/* Cartes des catégories dynamiques */}
        {visibleCategories.map((cat, idx) => {
          const active = isCategorySelected(cat);
          const tileBg = TILE_PASTELS[idx % TILE_PASTELS.length];
          return (
            <button
              key={cat._id}
              type="button"
              onClick={() => onSelect(cat._id)}
              aria-pressed={active}
              className={`group flex min-w-0 w-full cursor-pointer flex-col items-center justify-center rounded-2xl border px-3 py-5 text-center transition duration-200 hover:-translate-y-0.5 hover:shadow-md sm:px-4 sm:py-6 ${
                active
                  ? "border-[#b6d3f2] bg-alice-blue shadow-sm"
                  : "border-space-cadet/10 bg-white hover:border-space-cadet/25"
              }`}
            >
              <span
                aria-hidden="true"
                className={`flex h-12 w-12 items-center justify-center rounded-2xl text-2xl transition duration-200 group-hover:scale-110 sm:h-14 sm:w-14 sm:text-3xl ${tileBg}`}
              >
                {categoryEmoji(cat.slug)}
              </span>
              <span className="mt-2.5 w-full truncate font-display text-sm font-bold text-space-cadet sm:mt-3">
                {cat.nom}
              </span>
              <span className="mt-1 text-xs text-space-cadet/55">{formatArticlesCount(cat.nbProduits)}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

export default CategoryShowcase;
