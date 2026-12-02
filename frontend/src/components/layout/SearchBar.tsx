import { useEffect, useId, useState } from "react";
import type { FormEvent } from "react";
import { LoaderCircle, Search } from "lucide-react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { formatPrice } from "../../lib/format";
import { errorMessage } from "../../services/api/client";
import * as productService from "../../services/productService";
import type { Product } from "../../types";

// Barre de recherche de l'en-tête : envoie vers le catalogue filtré (/?q=…)
function SearchBar({ className = "" }: { className?: string }) {
  const navigate = useNavigate();
  const inputId = useId();
  const suggestionsId = useId();
  const [params] = useSearchParams();
  const [value, setValue] = useState(params.get("q") ?? "");
  const [suggestions, setSuggestions] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [suggestionError, setSuggestionError] = useState("");
  const [focused, setFocused] = useState(false);

  // Reste synchronisée quand la recherche change depuis le catalogue
  useEffect(() => {
    setValue(params.get("q") ?? "");
  }, [params]);

  useEffect(() => {
    const query = value.trim();
    if (query.length < 2) {
      setSuggestions([]);
      setLoading(false);
      setSuggestionError("");
      return;
    }

    let cancelled = false;
    const timeout = window.setTimeout(() => {
      setLoading(true);
      setSuggestionError("");
      productService
        .listProducts({ q: query, limit: 5 })
        .then((result) => {
          if (!cancelled) setSuggestions(result.data);
        })
        .catch((error: unknown) => {
          if (!cancelled) {
            setSuggestions([]);
            setSuggestionError(errorMessage(error));
          }
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 250);

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
    };
  }, [value]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const q = value.trim();
    setFocused(false);
    navigate({ pathname: "/", search: q ? `?q=${encodeURIComponent(q)}` : "", hash: "#trouvailles" });
  };

  const showSuggestions = focused && value.trim().length >= 2;

  return (
    <form
      onSubmit={handleSubmit}
      role="search"
      className={`relative flex min-w-0 items-center gap-1.5 rounded-2xl border border-space-cadet/10 bg-alice-blue p-1 transition focus-within:border-space-cadet/40 focus-within:bg-white focus-within:shadow-sm sm:gap-2 sm:p-1.5 ${className}`}
    >
      <Search size={17} className="ml-2.5 shrink-0 text-space-cadet/50 sm:ml-3" aria-hidden="true" />
      <label className="sr-only" htmlFor={inputId}>
        Rechercher un article
      </label>
      <input
        id={inputId}
        data-header-search
        type="search"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={showSuggestions}
        aria-controls={suggestionsId}
        value={value}
        onChange={(event) => setValue(event.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => window.setTimeout(() => setFocused(false), 150)}
        placeholder="Que recherchez-vous ?"
        className="min-w-0 flex-1 bg-transparent px-1 py-2 text-sm text-space-cadet outline-none placeholder:text-space-cadet/50 sm:text-[15px]"
      />
      <button
        type="submit"
        className="shrink-0 cursor-pointer rounded-xl bg-space-cadet px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-space-cadet/90 active:scale-[0.98] sm:px-5 sm:py-2.5 sm:text-sm"
      >
        Rechercher
      </button>
      {showSuggestions && (
        <div
          id={suggestionsId}
          role="listbox"
          aria-label="Suggestions d’articles"
          className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-2xl border border-space-cadet/10 bg-white p-2 shadow-xl"
        >
          {loading ? (
            <p className="flex items-center gap-2 px-3 py-3 text-sm text-space-cadet/60" role="status">
              <LoaderCircle size={15} className="animate-spin" aria-hidden="true" />
              Recherche…
            </p>
          ) : suggestionError ? (
            <p className="px-3 py-3 text-sm text-rose-700" role="alert">{suggestionError}</p>
          ) : suggestions.length ? (
            suggestions.map((product) => (
              <Link
                key={product._id}
                to={`/produits/${product._id}`}
                role="option"
                aria-selected="false"
                onClick={() => setFocused(false)}
                className="flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-space-cadet transition hover:bg-alice-blue"
              >
                <span className="min-w-0 truncate font-medium">{product.titre}</span>
                <span className="shrink-0 text-xs font-semibold text-space-cadet/65">{formatPrice(product.prix)}</span>
              </Link>
            ))
          ) : (
            <p className="px-3 py-3 text-sm text-space-cadet/60">Aucun article trouvé. Validez pour voir tous les résultats.</p>
          )}
        </div>
      )}
    </form>
  );
}

export default SearchBar;
