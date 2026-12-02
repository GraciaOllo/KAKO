import { createContext, useCallback, useContext, useMemo, useState } from "react";
import type { ReactNode } from "react";
import type { Product } from "../types";

const STORAGE_KEY = "kako_favorites";

interface FavoritesContextValue {
  favorites: Product[];
  count: number;
  isFavorite: (id: string) => boolean;
  toggle: (product: Product) => void;
  remove: (id: string) => void;
}

const FavoritesContext = createContext<FavoritesContextValue | null>(null);

function load(): Product[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as Product[]) : [];
  } catch {
    return [];
  }
}

function save(items: Product[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    /* stockage indisponible : les favoris restent valables pour la session */
  }
}

// Favoris enregistrés dans le navigateur (aucun appel serveur) : on garde un instantané de l'annonce
export function FavoritesProvider({ children }: { children: ReactNode }) {
  const [favorites, setFavorites] = useState<Product[]>(load);

  const update = useCallback((updater: (current: Product[]) => Product[]) => {
    setFavorites((current) => {
      const next = updater(current);
      save(next);
      return next;
    });
  }, []);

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

export function useFavorites(): FavoritesContextValue {
  const context = useContext(FavoritesContext);
  if (!context) throw new Error("useFavorites doit être utilisé dans un <FavoritesProvider>");
  return context;
}
