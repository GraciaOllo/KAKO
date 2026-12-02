import { Link } from "react-router-dom";

interface LogoProps {
  /** disposition verticale (pied de page) */
  stacked?: boolean;
}

// Logo KAKO : pastille jaune « K. » avec ombre marine + nom de la marque
function Logo({ stacked = false }: LogoProps) {
  return (
    <Link
      to="/"
      aria-label="KAKO, accueil"
      className={`inline-flex shrink-0 transition hover:opacity-90 ${stacked ? "flex-col items-start gap-2" : "items-center gap-2 sm:gap-3"}`}
    >
      <span
        aria-hidden="true"
        className="flex h-9 w-9 items-center justify-center rounded-xl bg-gargoyle-gas font-display text-lg font-extrabold text-space-cadet shadow-[2.5px_2.5px_0_0_var(--color-space-cadet)] sm:h-11 sm:w-11 sm:rounded-2xl sm:text-xl sm:shadow-[3px_3px_0_0_var(--color-space-cadet)]"
      >
        K.
      </span>
      <span
        className={`font-display text-xl font-extrabold tracking-tight sm:text-2xl ${stacked ? "text-indigo-soft" : "text-space-cadet"}`}
      >
        KAKO<span className="text-indigo-soft">.</span>
      </span>
    </Link>
  );
}

export default Logo;
