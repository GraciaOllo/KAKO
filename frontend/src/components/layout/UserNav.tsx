import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { ChevronDown, Heart, LogOut, MessageCircle, Package, Plus, Search, ShieldCheck, ShoppingBag, Store, User as UserIcon } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { useCart } from "../../contexts/CartContext";
import { useFavorites } from "../../contexts/FavoritesContext";

const iconButton =
  "relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-space-cadet/10 bg-white text-space-cadet transition hover:bg-alice-blue active:scale-95 sm:h-10 sm:w-10 sm:rounded-2xl";

function Badge({ value }: { value: number }) {
  return (
    <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-gargoyle-gas px-1 text-[11px] font-bold text-space-cadet">
      {value > 99 ? "99+" : value}
    </span>
  );
}

function focusSearch() {
  const inputs = Array.from(document.querySelectorAll<HTMLInputElement>("[data-header-search]"));
  inputs.find((input) => input.offsetParent !== null)?.focus();
}

function MenuLink({ to, icon, children, onClick }: { to: string; icon: ReactNode; children: ReactNode; onClick: () => void }) {
  return (
    <Link
      to={to}
      role="menuitem"
      onClick={onClick}
      className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-space-cadet transition hover:bg-alice-blue"
    >
      {icon}
      {children}
    </Link>
  );
}

// Menu du compte connecté : profil, annonces, commandes, administration, déconnexion
function AccountMenu({ unreadMessages }: { unreadMessages: number }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: MouseEvent) => {
      if (container.current && !container.current.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!user) return null;
  const close = () => setOpen(false);

  const handleLogout = () => {
    close();
    logout();
    navigate("/");
  };

  return (
    <div ref={container} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-space-cadet/10 bg-white pl-1.5 pr-2 text-xs font-semibold text-space-cadet transition hover:bg-alice-blue sm:h-10 sm:gap-2 sm:rounded-2xl sm:pl-2 sm:pr-3 sm:text-sm"
      >
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gargoyle-gas text-[11px] font-bold uppercase sm:h-7 sm:w-7 sm:text-xs">
          {user.nom.charAt(0)}
        </span>
        <span className="hidden max-w-20 truncate sm:inline">{user.nom.split(" ")[0]}</span>
        <ChevronDown size={14} aria-hidden="true" className={`transition ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 z-50 mt-2 w-56 origin-top-right animate-rise rounded-2xl border border-space-cadet/10 bg-white p-2 shadow-xl shadow-space-cadet/10"
        >
          <MenuLink to="/profil" icon={<UserIcon size={16} aria-hidden="true" />} onClick={close}>
            Mon profil
          </MenuLink>
          <MenuLink to="/mes-annonces" icon={<Store size={16} aria-hidden="true" />} onClick={close}>
            Mes annonces
          </MenuLink>
          <MenuLink to="/commandes" icon={<Package size={16} aria-hidden="true" />} onClick={close}>
            Mes commandes
          </MenuLink>
          <MenuLink to="/messages" icon={<MessageCircle size={16} aria-hidden="true" />} onClick={close}>
            Mes conversations{unreadMessages > 0 ? ` · ${unreadMessages} non lu${unreadMessages > 1 ? "s" : ""}` : ""}
          </MenuLink>
          {user.role === "ADMIN" && (
            <MenuLink to="/admin" icon={<ShieldCheck size={16} aria-hidden="true" />} onClick={close}>
              Administration
            </MenuLink>
          )}
          <button
            type="button"
            role="menuitem"
            onClick={handleLogout}
            className="mt-1 flex w-full items-center gap-3 rounded-xl border-t border-space-cadet/10 px-3 py-2.5 text-sm font-medium text-rose-700 transition hover:bg-rose-50"
          >
            <LogOut size={16} aria-hidden="true" />
            Se déconnecter
          </button>
        </div>
      )}
    </div>
  );
}

// Actions de l'en-tête : recherche, favoris, panier, compte, bouton Vendre
function UserNav({ unreadMessages = 0 }: { unreadMessages?: number }) {
  const { user } = useAuth();
  const { count: cartCount } = useCart();
  const { count: favoritesCount } = useFavorites();
  const location = useLocation();
  const showingFavorites = location.pathname === "/" && new URLSearchParams(location.search).get("favoris") === "1";

  return (
    <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
      <button type="button" onClick={focusSearch} className={`${iconButton} hidden xl:flex`} aria-label="Rechercher">
        <Search size={17} aria-hidden="true" />
      </button>

      <Link
        to={showingFavorites ? "/#trouvailles" : "/?favoris=1#trouvailles"}
        className={`${iconButton} ${showingFavorites ? "!border-space-cadet/30 !bg-alice-blue" : ""}`}
        aria-label={`Mes favoris, ${favoritesCount} article(s)`}
        title="Voir mes favoris"
      >
        <Heart size={17} aria-hidden="true" className={showingFavorites ? "fill-rose-500 text-rose-500" : ""} />
        <Badge value={favoritesCount} />
      </Link>

      <Link to="/panier" className={iconButton} aria-label={`Panier, ${cartCount} article(s)`}>
        <ShoppingBag size={17} aria-hidden="true" />
        <Badge value={user ? cartCount : 0} />
      </Link>

      {user && (
        <Link
          to="/messages"
          className={iconButton}
          aria-label={`Messages${unreadMessages > 0 ? `, ${unreadMessages} non lu(s)` : ""}`}
          title={unreadMessages > 0 ? `${unreadMessages} message(s) non lu(s)` : "Mes conversations"}
        >
          <MessageCircle size={17} aria-hidden="true" />
          {unreadMessages > 0 && <Badge value={unreadMessages} />}
        </Link>
      )}

      {user ? (
        <AccountMenu unreadMessages={unreadMessages} />
      ) : (
        <Link
          to="/connexion"
          state={{ from: location.pathname }}
          className="hidden h-10 shrink-0 items-center whitespace-nowrap rounded-2xl border border-space-cadet/10 bg-white px-4 text-sm font-semibold text-space-cadet transition hover:bg-alice-blue sm:flex"
        >
          Connexion
        </Link>
      )}

      <Link
        to="/vendre"
        aria-label="Vendre un article"
        className="flex h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-xl bg-gargoyle-gas px-2.5 text-xs font-bold text-space-cadet transition hover:brightness-95 active:scale-95 sm:h-10 sm:gap-1.5 sm:rounded-2xl sm:px-4 sm:text-sm"
      >
        <Plus size={15} aria-hidden="true" />
        <span className="hidden min-[380px]:inline">Vendre</span>
      </Link>
    </div>
  );
}

export default UserNav;
