import type { CSSProperties } from "react";
import { ArrowUpRight, Plus } from "lucide-react";
import { Link } from "react-router-dom";
import type { Category } from "../../types";

interface HeroSectionProps {
  categories: Category[];
  minTechPrice: number | null;
  onExplore: () => void;
  onSelectCategory: (categoryId: string) => void;
}

function findCategoryId(categories: Category[], slugs: string[]): string {
  for (const cat of categories) {
    if (slugs.includes(cat.slug)) return cat._id;
    const child = cat.enfants?.find((sub) => slugs.includes(sub.slug));
    if (child) return child._id;
  }
  return "";
}

function formatCompactPrice(price: number): string {
  const digits = new Intl.NumberFormat("fr-FR").format(price).replace(/[\u202f\u00a0]/g, " ");
  return `À partir de ${digits} F`;
}

function HeroSection({ categories, minTechPrice, onExplore, onSelectCategory }: HeroSectionProps) {
  const techId = findCategoryId(categories, ["electronique", "telephones", "ordinateurs"]);
  const styleId = findCategoryId(categories, ["chaussures", "mode-et-vetements", "sacs-et-accessoires"]);
  const maisonId = findCategoryId(categories, ["maison-et-mobilier", "decoration", "meubles"]);

  const handleCardClick = (catId: string) => {
    if (catId) onSelectCategory(catId);
    else onExplore();
  };

  return (
    <section className="relative overflow-hidden rounded-b-[2rem] bg-gradient-to-b from-alice-blue via-[#eef6fe] to-[#eaf4fd] sm:rounded-b-[2.75rem]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-white/70 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 right-1/4 h-64 w-64 rounded-full bg-gargoyle-gas/25 blur-3xl"
      />

      <div className="relative mx-auto grid w-full max-w-[1440px] items-center gap-10 px-4 pb-12 pt-8 sm:px-6 sm:pb-16 sm:pt-14 lg:grid-cols-[1.06fr_0.94fr] lg:gap-10 lg:px-10 lg:pb-20 lg:pt-16">
        {/* Colonne gauche : accroche + CTA */}
        <div className="animate-rise min-w-0 max-w-2xl">
          <div className="inline-flex items-center gap-3">
            <span className="h-[2px] w-7 rounded-full bg-gargoyle-gas" aria-hidden="true" />
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-space-cadet/65 sm:text-xs">
              Le bon plan est déjà là
            </p>
          </div>

          <h1 className="mt-4 font-display text-[2.15rem] font-extrabold leading-[1.06] tracking-[-0.025em] text-space-cadet min-[400px]:text-[2.55rem] sm:mt-5 sm:text-5xl lg:text-[3.55rem] xl:text-[4.2rem]">
            Les bonnes
            <br />
            trouvailles ont{" "}
            <span className="font-accent text-[1.12em] font-normal italic tracking-normal text-indigo-soft">une</span>
            <br />
            <span className="font-accent text-[1.12em] font-normal italic tracking-normal text-indigo-soft">
              seconde vie.
            </span>
          </h1>

          <p className="mt-5 max-w-lg text-sm leading-relaxed text-space-cadet/70 sm:mt-6 sm:text-[17px]">
            Mode, tech, maison et petits trésors. Achetez d'occasion auprès de vendeurs locaux ou vendez ce que vous
            n'utilisez plus, simplement.
          </p>

          <div className="mt-7 flex flex-col gap-3 min-[420px]:flex-row min-[420px]:flex-wrap min-[420px]:items-center sm:mt-8 sm:gap-3.5">
            <button
              type="button"
              onClick={onExplore}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-space-cadet px-6 py-3.5 text-sm font-semibold text-white shadow-md shadow-space-cadet/15 transition hover:-translate-y-0.5 hover:bg-space-cadet/90 active:scale-[0.98] min-[420px]:w-auto"
            >
              Explorer les articles
              <ArrowUpRight size={16} aria-hidden="true" />
            </button>

            <Link
              to="/vendre"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gargoyle-gas px-6 py-3.5 text-sm font-bold text-space-cadet shadow-sm transition hover:-translate-y-0.5 hover:brightness-95 active:scale-[0.98] min-[420px]:w-auto"
            >
              <Plus size={16} strokeWidth={2.5} aria-hidden="true" />
              Vendre un article
            </Link>
          </div>
        </div>

        {/* Colonne droite : composition visuelle interactive */}
        <div className="relative mx-auto flex h-[270px] w-full max-w-[340px] items-center justify-center min-[420px]:h-[300px] min-[420px]:max-w-[390px] sm:h-[370px] sm:max-w-[500px] lg:h-[395px] lg:max-w-[520px]">
          {/* Disque jaune signature en arrière-plan */}
          <div
            aria-hidden="true"
            className="absolute right-2 top-1/2 h-[200px] w-[200px] -translate-y-1/2 rounded-full bg-gargoyle-gas shadow-inner min-[420px]:h-[230px] min-[420px]:w-[230px] sm:right-4 sm:h-[300px] sm:w-[300px] lg:h-[320px] lg:w-[320px]"
          />

          {/* Carte arrière gauche : Maison & déco */}
          <button
            type="button"
            onClick={() => handleCardClick(maisonId)}
            style={{ "--r": "-6deg", animationDelay: "0.8s" } as CSSProperties}
            className="animate-float group absolute left-1 top-3 z-10 w-[124px] cursor-pointer rounded-2xl border border-space-cadet/5 bg-white p-2 text-left shadow-[0_18px_40px_-14px_rgba(32,42,85,0.16)] transition duration-300 hover:z-30 hover:scale-[1.03] min-[420px]:w-[140px] sm:left-4 sm:top-8 sm:w-[175px] sm:rounded-3xl sm:p-3"
          >
            <div className="flex aspect-[4/3] items-center justify-center rounded-xl bg-[#dff1e8] text-3xl transition duration-300 group-hover:scale-105 sm:rounded-2xl sm:text-5xl">
              <span aria-hidden="true">🪴</span>
            </div>
            <p className="mt-2 truncate font-display text-[11px] font-bold text-space-cadet sm:mt-2.5 sm:text-sm">
              Maison & déco
            </p>
            <p className="truncate text-[9px] text-space-cadet/55 sm:text-[11px]">Objets qui durent</p>
          </button>

          {/* Carte avant gauche : Style à prix doux */}
          <button
            type="button"
            onClick={() => handleCardClick(styleId)}
            style={{ "--r": "4deg", animationDelay: "0.2s" } as CSSProperties}
            className="animate-float group absolute bottom-2 left-3 z-20 w-[142px] cursor-pointer rounded-2xl border border-space-cadet/5 bg-white p-2 text-left shadow-[0_22px_50px_-12px_rgba(32,42,85,0.2)] transition duration-300 hover:z-30 hover:scale-[1.03] min-[420px]:left-5 min-[420px]:w-[162px] sm:bottom-5 sm:left-10 sm:w-[200px] sm:rounded-3xl sm:p-3.5"
          >
            <div className="flex aspect-[4/3] items-center justify-center rounded-xl bg-[#fbe8e0] text-4xl transition duration-300 group-hover:scale-105 sm:rounded-2xl sm:text-6xl">
              <span aria-hidden="true">👟</span>
            </div>
            <p className="mt-2 truncate font-display text-[11px] font-bold text-space-cadet sm:mt-2.5 sm:text-sm">
              Style à prix doux
            </p>
            <p className="truncate text-[9px] text-space-cadet/55 sm:text-[11px]">Le style, sans le prix neuf</p>
          </button>

          {/* Carte vedette droite : Tech seconde main */}
          <button
            type="button"
            onClick={() => handleCardClick(techId)}
            style={{ "--r": "4.5deg", animationDelay: "1.4s" } as CSSProperties}
            className="animate-float group absolute right-1 top-6 z-20 w-[162px] cursor-pointer rounded-2xl border border-space-cadet/5 bg-white p-2.5 text-left shadow-[0_25px_55px_-14px_rgba(32,42,85,0.22)] transition duration-300 hover:z-30 hover:scale-[1.03] min-[420px]:right-2 min-[420px]:w-[184px] sm:right-5 sm:top-10 sm:w-[230px] sm:rounded-3xl sm:p-4"
          >
            <div className="flex aspect-[4/3] items-center justify-center rounded-xl bg-gradient-to-br from-[#e7ecf6] via-[#f1ede6] to-[#f4ece0] text-4xl transition duration-300 group-hover:scale-105 sm:rounded-2xl sm:text-6xl">
              <span aria-hidden="true">📱</span>
            </div>
            <div className="mt-2.5 flex items-end justify-between gap-1.5 sm:mt-3 sm:gap-2">
              <div className="min-w-0">
                <p className="truncate text-[9px] font-medium text-space-cadet/60 sm:text-xs">Tech seconde main</p>
                <p className="mt-0.5 truncate font-display text-[11px] font-extrabold text-space-cadet sm:text-[15px]">
                  {formatCompactPrice(minTechPrice ?? 9000)}
                </p>
              </div>
              <span className="shrink-0 rounded-md bg-[#dff1e8] px-1.5 py-0.5 text-[9px] font-bold leading-tight text-[#1c6b48] sm:rounded-lg sm:px-2 sm:py-1 sm:text-[10px]">
                Bon plan
              </span>
            </div>
          </button>
        </div>
      </div>
    </section>
  );
}

export default HeroSection;
