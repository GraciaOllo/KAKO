import { useEffect, useId, useState } from "react";
import type { FormEvent } from "react";
import { Search } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";

// Barre de recherche de l'en-tête : envoie vers le catalogue filtré (/?q=…)
function SearchBar({ className = "" }: { className?: string }) {
  const navigate = useNavigate();
  const inputId = useId();
  const [params] = useSearchParams();
  const [value, setValue] = useState(params.get("q") ?? "");

  // Reste synchronisée quand la recherche change depuis le catalogue
  useEffect(() => {
    setValue(params.get("q") ?? "");
  }, [params]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const q = value.trim();
    navigate({ pathname: "/", search: q ? `?q=${encodeURIComponent(q)}` : "", hash: "#trouvailles" });
  };

  return (
    <form
      onSubmit={handleSubmit}
      role="search"
      className={`min-w-0 items-center gap-1.5 rounded-2xl border border-space-cadet/10 bg-alice-blue p-1 transition focus-within:border-space-cadet/40 focus-within:bg-white focus-within:shadow-sm sm:gap-2 sm:p-1.5 ${className}`}
    >
      <Search size={17} className="ml-2.5 shrink-0 text-space-cadet/50 sm:ml-3" aria-hidden="true" />
      <label className="sr-only" htmlFor={inputId}>
        Rechercher un article
      </label>
      <input
        id={inputId}
        data-header-search
        type="search"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Que recherchez-vous ?"
        className="min-w-0 flex-1 bg-transparent px-1 py-2 text-sm text-space-cadet outline-none placeholder:text-space-cadet/50 sm:text-[15px]"
      />
      <button
        type="submit"
        className="shrink-0 cursor-pointer rounded-xl bg-space-cadet px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-space-cadet/90 active:scale-[0.98] sm:px-5 sm:py-2.5 sm:text-sm"
      >
        Rechercher
      </button>
    </form>
  );
}

export default SearchBar;
