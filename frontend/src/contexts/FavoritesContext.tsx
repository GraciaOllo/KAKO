import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import type { Product } from "../types";
import { useAuth } from "./AuthContext";

const LEGACY_STORAGE_KEY = "kako_favorites";
const STORAGE_KEY_PREFIX = "kako_favorites:";

interface FavoritesContextValue {
  favorites: Product[];
  count: number;
  isFavorite: (id: string) => boolean;
  toggle: (product: Product) => void;
  remove: (id: string) => void;
}

const FavoritesContext = createContext<FavoritesContextValue | null>(null);

function load(storageKey: string): Product[] {
  try {
    const raw = localStorage.getItem(storageKey);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as Product[]) : [];
  } catch {
    return [];
  }
}

function save(storageKey: string, items: Product[]): void {
  try {
    localStorage.setItem(storageKey, JSON.stringify(items));
  } catch {
    /* stockage indisponible : les favoris restent valables pour la session */
  }
}

function ScopedFavoritesProvider({
  children,
  storageKey,
}: {
  children: ReactNode;
  storageKey: string;
}) {
  const [favorites, setFavorites] = useState<Product[]>(() => load(storageKey));

  const update = useCallback((updater: (current: Product[]) => Product[]) => {
    setFavorites((current) => {
      const next = updater(current);
      save(storageKey, next);
      return next;
    });
  }, [storageKey]);

  const isFavorite = useCallback((id: string) => favorites.some((p) => p._id === id), [favorites]);

  const toggle = useCallback(
    (product: Product) =>
      update((current) =>
        current.some((p) => p._id === product._id)
          ? current.filter((p) => p._id !== product._id)
          : [product, ...current],
      ),
    [update],
  );

  const remove = useCallback((id: string) => update((current) => current.filter((p) => p._id !== id)), [update]);

  const value = useMemo<FavoritesContextValue>(
    () => ({ favorites, count: favorites.length, isFavorite, toggle, remove }),
    [favorites, isFavorite, toggle, remove],
  );

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}

// Les instantanés restent locaux, mais chaque compte utilise un espace de stockage distinct.
export function FavoritesProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const scope = user?._id ?? "guest";
  const storageKey = `${STORAGE_KEY_PREFIX}${scope}`;

  useEffect(() => {
    try {
      localStorage.removeItem(LEGACY_STORAGE_KEY);
    } catch (error) {
      console.warn("Impossible de supprimer les anciens favoris partagés du navigateur.", error);
    }
  }, []);

  return (
    <ScopedFavoritesProvider key={scope} storageKey={storageKey}>
      {children}
    </ScopedFavoritesProvider>
  );
}

export function useFavorites(): FavoritesContextValue {
  const context = useContext(FavoritesContext);
  if (!context) throw new Error("useFavorites doit être utilisé dans un <FavoritesProvider>");
  return context;
}
