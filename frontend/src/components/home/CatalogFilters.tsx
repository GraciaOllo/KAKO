import type { FormEvent } from "react";
import { CITIES } from "../../lib/format";
import { CONDITIONS, CONDITION_LABELS } from "../../lib/labels";
import type { Category } from "../../types";

export interface CatalogDraft {
  q: string;
  categorie: string;
  prixMin: string;
  prixMax: string;
  etat: string;
  ville: string;
  sort: string;
  favoris: boolean;
}

interface CatalogFiltersProps {
  draft: CatalogDraft;
  categories: Category[];
  hasFilters: boolean;
  onUpdate: (patch: Partial<CatalogDraft>, applyNow?: boolean) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onReset: () => void;
}

const BUDGET_DEAL_LIMIT = "25000";

function CatalogFilters({
  draft,
  categories,
  hasFilters,
  onUpdate,
  onSubmit,
  onReset,
}: CatalogFiltersProps) {
  const isBudgetDealChecked = draft.prixMax === BUDGET_DEAL_LIMIT && draft.prixMin === "";

  const handleBudgetDealToggle = (checked: boolean) => {
    if (checked) {
      onUpdate({ prixMin: "", prixMax: BUDGET_DEAL_LIMIT }, true);
    } else {
      onUpdate({ prixMax: "" }, true);
    }
  };

  return (
    <form
      onSubmit={onSubmit}
      aria-label="Affiner les résultats"
      className="rounded-2xl border border-space-cadet/10 bg-white p-5 shadow-[0_2px_12px_rgba(32,42,85,0.03)]"
    >
      <div className="flex items-start justify-between gap-2 pb-4">
        <h3 className="font-display text-[15px] font-bold leading-snug text-space-cadet">
          Affiner les
          <br />
          résultats
        </h3>
        <button
          type="button"
          onClick={onReset}
          disabled={!hasFilters}
          className="cursor-pointer text-xs font-semibold text-space-cadet/55 transition hover:text-space-cadet disabled:cursor-not-allowed disabled:opacity-40"
        >
          Réinitialiser
        </button>
      </div>

      {/* Catégorie (boutons radio) */}
      <fieldset className="border-t border-space-cadet/10 py-4">
        <legend className="mb-3 text-xs font-bold text-space-cadet">Catégorie</legend>
        <div className="space-y-2.5">
          <label className="flex cursor-pointer items-center gap-2.5 text-sm text-space-cadet/85">
            <input
              type="radio"
              name="filter-category"
              value=""
              checked={draft.categorie === ""}
              onChange={() => onUpdate({ categorie: "" }, true)}
              className="h-4 w-4 cursor-pointer accent-space-cadet"
            />
            <span className={draft.categorie === "" ? "font-semibold text-space-cadet" : ""}>Tout</span>
          </label>

          {categories.map((cat) => {
            const selectedParent = draft.categorie === cat._id;
            const hasSelectedChild = Boolean(cat.enfants?.some((sub) => sub._id === draft.categorie));
            return (
              <div key={cat._id} className="space-y-2">
                <label className="flex cursor-pointer items-center gap-2.5 text-sm text-space-cadet/80 hover:text-space-cadet">
                  <input
                    type="radio"
                    name="filter-category"
                    value={cat._id}
                    checked={selectedParent}
                    onChange={() => onUpdate({ categorie: cat._id }, true)}
                    className="h-4 w-4 shrink-0 cursor-pointer accent-space-cadet"
                  />
                  <span className={`truncate ${selectedParent ? "font-semibold text-space-cadet" : ""}`}>
                    {cat.nom}
                  </span>
                </label>

                {(selectedParent || hasSelectedChild) && cat.enfants && cat.enfants.length > 0 && (
                  <div className="ml-6 space-y-1.5 border-l border-space-cadet/10 pl-3">
                    {cat.enfants.map((sub) => (
                      <label
                        key={sub._id}
                        className="flex cursor-pointer items-center gap-2 text-xs text-space-cadet/70 hover:text-space-cadet"
                      >
                        <input
                          type="radio"
                          name="filter-category"
                          value={sub._id}
                          checked={draft.categorie === sub._id}
                          onChange={() => onUpdate({ categorie: sub._id }, true)}
                          className="h-3.5 w-3.5 shrink-0 cursor-pointer accent-space-cadet"
                        />
                        <span className={`truncate ${draft.categorie === sub._id ? "font-semibold text-space-cadet" : ""}`}>
                          {sub.nom}
                        </span>
                      </label>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </fieldset>

      {/* Ville */}
      <div className="border-t border-space-cadet/10 py-4">
        <label htmlFor="sidebar-ville" className="mb-2.5 block text-xs font-bold text-space-cadet">
          Ville
        </label>
        <select
          id="sidebar-ville"
          value={draft.ville}
          onChange={(e) => onUpdate({ ville: e.target.value }, true)}
          className="w-full cursor-pointer rounded-xl border border-space-cadet/15 bg-white px-3 py-2.5 text-sm text-space-cadet outline-none transition focus:border-space-cadet focus:ring-2 focus:ring-gargoyle-gas"
        >
          <option value="">Toutes les villes</option>
          {CITIES.filter((c) => c !== "Autre").map((city) => (
            <option key={city} value={city}>
              {city}
            </option>
          ))}
        </select>
      </div>

      {/* État de l'article */}
      <fieldset className="border-t border-space-cadet/10 py-4">
        <legend className="mb-3 text-xs font-bold text-space-cadet">État de l'article</legend>
        <div className="space-y-2.5">
          <label className="flex cursor-pointer items-center gap-2.5 text-sm text-space-cadet/85">
            <input
              type="radio"
              name="filter-condition"
              value=""
              checked={draft.etat === ""}
              onChange={() => onUpdate({ etat: "" }, true)}
              className="h-4 w-4 cursor-pointer accent-space-cadet"
            />
            <span className={draft.etat === "" ? "font-semibold text-space-cadet" : ""}>Tous les états</span>
          </label>

          {CONDITIONS.map((cond) => (
            <label
              key={cond}
              className="flex cursor-pointer items-center gap-2.5 text-sm text-space-cadet/80 hover:text-space-cadet"
            >
              <input
                type="radio"
                name="filter-condition"
                value={cond}
                checked={draft.etat === cond}
                onChange={() => onUpdate({ etat: cond }, true)}
                className="h-4 w-4 cursor-pointer accent-space-cadet"
              />
              <span className={draft.etat === cond ? "font-semibold text-space-cadet" : ""}>
                {CONDITION_LABELS[cond]}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {/* Budget (FCFA) */}
      <div className="border-t border-space-cadet/10 py-4">
        <p className="mb-2.5 text-xs font-bold text-space-cadet">Budget (FCFA)</p>
        <div className="grid grid-cols-2 gap-2.5">
          <input
            type="number"
            min={0}
            inputMode="numeric"
            aria-label="Prix minimum en FCFA"
            placeholder="Min."
            value={draft.prixMin}
            onChange={(e) => onUpdate({ prixMin: e.target.value })}
            className="min-w-0 w-full rounded-xl border border-space-cadet/15 bg-white px-2.5 py-2 text-sm text-space-cadet outline-none transition placeholder:text-space-cadet/40 focus:border-space-cadet focus:ring-2 focus:ring-gargoyle-gas"
          />
          <input
            type="number"
            min={0}
            inputMode="numeric"
            aria-label="Prix maximum en FCFA"
            placeholder="Max."
            value={draft.prixMax}
            onChange={(e) => onUpdate({ prixMax: e.target.value })}
            className="min-w-0 w-full rounded-xl border border-space-cadet/15 bg-white px-2.5 py-2 text-sm text-space-cadet outline-none transition placeholder:text-space-cadet/40 focus:border-space-cadet focus:ring-2 focus:ring-gargoyle-gas"
          />
        </div>

        <label className="mt-4 flex cursor-pointer items-center gap-2.5 text-xs font-medium text-space-cadet/75 hover:text-space-cadet">
          <input
            type="checkbox"
            checked={isBudgetDealChecked}
            onChange={(e) => handleBudgetDealToggle(e.target.checked)}
            className="h-4 w-4 cursor-pointer rounded accent-space-cadet"
          />
          <span>Articles à prix doux (≤ 25 000 F)</span>
        </label>
      </div>

      <button
        type="submit"
        className="mt-1 w-full cursor-pointer rounded-xl bg-space-cadet px-4 py-3 text-sm font-semibold text-white transition hover:bg-space-cadet/90 active:scale-[0.98]"
      >
        Afficher les résultats
      </button>
    </form>
  );
}

export default CatalogFilters;
