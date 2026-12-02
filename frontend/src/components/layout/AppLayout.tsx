import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import Footer from "./Footer";
import Logo from "./Logo";
import SearchBar from "./SearchBar";
import UserNav from "./UserNav";

const NAV_LINKS = [
  { label: "Découvrir", to: "/#trouvailles" },
  { label: "Catégories", to: "/#categories" },
  { label: "Vendre un article", to: "/vendre" },
];

const navLinkClass =
  "whitespace-nowrap rounded-xl px-3 py-2 text-sm font-semibold text-space-cadet/80 transition hover:bg-alice-blue hover:text-space-cadet";

function AppLayout() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const isHome = pathname === "/";

  // Referme le menu mobile à chaque changement de page
  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  // Nouvelle page : on repart du haut (les liens #ancre sont gérés par la page d'accueil)
  useEffect(() => {
    if (!window.location.hash) window.scrollTo({ top: 0 });
  }, [pathname]);

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <div className="bg-space-cadet px-4 py-2 text-center text-xs text-white sm:text-[13px]">
        <span aria-hidden="true">♻️ </span>
        La seconde vie des bonnes trouvailles ·{" "}
        <strong className="font-semibold text-gargoyle-gas">Achetez malin. Vendez simplement.</strong>
      </div>

      <header className="sticky top-0 z-40 border-b border-space-cadet/10 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-[1440px] items-center gap-2 px-3 py-2.5 sm:gap-3 sm:px-6 sm:py-3 lg:gap-4 lg:px-10">
          <Logo />

          <nav aria-label="Navigation principale" className="hidden shrink-0 items-center gap-0.5 xl:flex">
            {NAV_LINKS.map((link) => (
              <Link key={link.label} to={link.to} className={navLinkClass}>
                {link.label}
              </Link>
            ))}
          </nav>

          <SearchBar className="mx-auto hidden min-w-0 flex-1 max-w-xl md:flex" />

          <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2 md:ml-0">
            <UserNav />
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              aria-label={menuOpen ? "Fermer le menu" : "Ouvrir le menu"}
              className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-space-cadet/10 bg-white text-space-cadet transition hover:bg-alice-blue sm:h-10 sm:w-10 sm:rounded-2xl xl:hidden"
            >
              {menuOpen ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
            </button>
          </div>
        </div>

        <div className="px-3 pb-2.5 sm:px-6 sm:pb-3 md:hidden">
          <SearchBar className="flex w-full" />
        </div>

        {menuOpen && (
          <nav
            id="mobile-menu"
            aria-label="Menu mobile"
            className="animate-rise border-t border-space-cadet/10 bg-white px-4 py-3 sm:px-6 xl:hidden"
          >
            <ul className="space-y-1">
              {NAV_LINKS.map((link) => (
                <li key={link.label}>
                  <Link to={link.to} className={`block ${navLinkClass}`} onClick={() => setMenuOpen(false)}>
                    {link.label}
                  </Link>
                </li>
              ))}
              {!user && (
                <>
                  <li>
                    <Link to="/connexion" className={`block ${navLinkClass}`} onClick={() => setMenuOpen(false)}>
                      Connexion
                    </Link>
                  </li>
                  <li>
                    <Link to="/inscription" className={`block ${navLinkClass}`} onClick={() => setMenuOpen(false)}>
                      Créer un compte
                    </Link>
                  </li>
                </>
              )}
            </ul>
          </nav>
        )}
      </header>

      <main
        className={
          isHome
            ? "w-full min-w-0 flex-1"
            : "mx-auto flex w-full min-w-0 max-w-6xl flex-1 items-start px-4 py-8 sm:px-8 sm:py-14"
        }
      >
        <Outlet />
      </main>

      <Footer />
    </div>
  );
}

export default AppLayout;
