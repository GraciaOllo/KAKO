import { useEffect, useState } from "react";
import { ShieldCheck, X } from "lucide-react";

interface TrustStripProps {
  favoritesCount: number;
  showingFavorites: boolean;
  onExplore: () => void;
  onFilterCity: () => void;
  onToggleFavorites: () => void;
}

const SAFETY_TIPS = [
  "Privilégiez une rencontre dans un lieu public et fréquenté pour inspecter l'article avant paiement.",
  "Vérifiez l'état réel du produit (écran, batterie, fermetures, accessoires) au moment de la remise.",
  "Ne partagez jamais vos codes PIN Mobile Money ou vos identifiants bancaires par message.",
  "Conservez les échanges liés à votre commande et signalez toute annonce suspecte.",
];

function TrustStrip({
  favoritesCount,
  showingFavorites,
  onExplore,
  onFilterCity,
  onToggleFavorites,
}: TrustStripProps) {
  const [safetyOpen, setSafetyOpen] = useState(false);

  useEffect(() => {
    if (!safetyOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSafetyOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [safetyOpen]);

  const items = [
    {
      emoji: "♻️",
      title: "La seconde vie",
      subtitle: "Moins de gaspillage",
      onClick: onExplore,
      active: false,
    },
    {
      emoji: "📍",
      title: "Près de chez vous",
      subtitle: "Filtrez par ville",
      onClick: onFilterCity,
      active: false,
    },
    {
      emoji: showingFavorites ? "❤️" : "🤍",
      title: favoritesCount > 0 ? `Vos favoris (${favoritesCount})` : "Vos favoris",
      subtitle: showingFavorites ? "Filtre favoris actif" : "Gardez vos pépites",
      onClick: onToggleFavorites,
      active: showingFavorites,
    },
    {
      emoji: "🔒",
      title: "Restez vigilant",
      subtitle: "Conseils d'achat sûr",
      onClick: () => setSafetyOpen(true),
      active: false,
    },
  ];

  return (
    <>
      <section aria-label="Nos engagements" className="border-b border-space-cadet/10 bg-white">
        <div className="mx-auto grid w-full max-w-[1440px] grid-cols-1 gap-2 px-4 py-5 min-[440px]:grid-cols-2 sm:gap-3 sm:px-6 sm:py-6 lg:grid-cols-4 lg:gap-5 lg:px-10">
          {items.map((item) => (
            <button
              key={item.title}
              type="button"
              onClick={item.onClick}
              className={`group flex min-w-0 cursor-pointer items-center gap-3 rounded-2xl px-2.5 py-2 text-left transition hover:bg-alice-blue/70 sm:gap-3.5 sm:px-3 sm:py-2.5 ${
                item.active ? "bg-alice-blue ring-1 ring-space-cadet/15" : ""
              }`}
            >
              <span
                aria-hidden="true"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-alice-blue text-base transition group-hover:scale-105 sm:h-11 sm:w-11 sm:rounded-2xl sm:text-lg"
              >
                {item.emoji}
              </span>
              <span className="min-w-0">
                <span className="block truncate font-display text-sm font-bold text-space-cadet">{item.title}</span>
                <span className="block truncate text-xs text-space-cadet/60">{item.subtitle}</span>
              </span>
            </button>
          ))}
        </div>
      </section>

      {safetyOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="safety-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-space-cadet/45 p-4 backdrop-blur-xs"
          onClick={() => setSafetyOpen(false)}
        >
          <div
            className="w-full max-w-lg animate-rise rounded-3xl border border-space-cadet/10 bg-white p-6 shadow-2xl sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-alice-blue text-space-cadet">
                  <ShieldCheck size={20} aria-hidden="true" />
                </span>
                <div>
                  <h2 id="safety-modal-title" className="font-display text-xl font-bold text-space-cadet">
                    Conseils d'achat sûr
                  </h2>
                  <p className="text-sm text-space-cadet/65">Les bons réflexes pour acheter sereinement sur KAKO.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSafetyOpen(false)}
                aria-label="Fermer"
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-space-cadet/10 text-space-cadet/70 transition hover:bg-alice-blue hover:text-space-cadet"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <ul className="mt-5 space-y-3 text-sm leading-6 text-space-cadet/80">
              {SAFETY_TIPS.map((tip) => (
                <li key={tip} className="flex gap-2.5">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-gargoyle-gas ring-2 ring-space-cadet/20" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setSafetyOpen(false)}
                className="cursor-pointer rounded-xl bg-space-cadet px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-space-cadet/90"
              >
                J'ai compris
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default TrustStrip;
