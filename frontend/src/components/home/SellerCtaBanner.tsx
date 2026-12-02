import { Plus } from "lucide-react";
import { Link } from "react-router-dom";

function SellerCtaBanner() {
  return (
    <section className="mx-auto w-full max-w-[1440px] px-4 pb-14 pt-2 sm:px-6 sm:pb-20 sm:pt-4 lg:px-10">
      <div className="relative overflow-hidden rounded-[24px] bg-space-cadet px-5 py-9 text-white shadow-xl shadow-space-cadet/15 sm:rounded-[28px] sm:px-10 sm:py-14 lg:px-14">
        {/* Filigrane géométrique « K » en arrière-plan */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-[16%] top-1/2 hidden -translate-y-1/2 select-none font-display text-[17rem] font-extrabold leading-none text-white/[0.045] md:block lg:right-[24%] lg:text-[21rem]"
        >
          K
        </span>

        <div className="relative z-10 flex flex-col items-start justify-between gap-7 lg:flex-row lg:items-center lg:gap-8">
          <div className="min-w-0 max-w-xl">
            <div className="inline-flex items-center gap-3">
              <span className="h-[2px] w-7 rounded-full bg-gargoyle-gas" aria-hidden="true" />
              <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-white/70 sm:text-xs">
                Votre placard cache un trésor
              </p>
            </div>

            <h2 className="mt-3 font-display text-2xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl">
              Vous ne l'utilisez plus ? Quelqu'un le cherche.
            </h2>

            <p className="mt-3.5 text-sm leading-relaxed text-white/75 sm:mt-4 sm:text-base">
              Publiez votre annonce, ajoutez quelques détails et donnez une nouvelle vie à vos objets. La vente
              commence par une bonne photo et une description honnête.
            </p>
          </div>

          <Link
            to="/vendre"
            className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-gargoyle-gas px-6 py-3.5 text-sm font-bold text-space-cadet shadow-lg shadow-black/15 transition hover:-translate-y-0.5 hover:brightness-95 active:scale-[0.98] sm:w-auto"
          >
            <Plus size={16} strokeWidth={2.5} aria-hidden="true" />
            Déposer une annonce
          </Link>
        </div>
      </div>
    </section>
  );
}

export default SellerCtaBanner;
