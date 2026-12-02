import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { ApiError } from "../services/api/client";
import * as cartService from "../services/cartService";
import type { Cart } from "../types";
import { useAuth } from "./AuthContext";

interface CartContextValue {
  cart: Cart | null;
  /** nombre d'exemplaires dans le panier (pastille de l'en-tête) */
  count: number;
  loading: boolean;
  refresh: () => Promise<void>;
  /** à appeler depuis la page produit : ajoute l'article (erreur 401 si non connecté) */
  addToCart: (produitId: string, quantite?: number) => Promise<void>;
  updateQuantity: (produitId: string, quantite: number) => Promise<void>;
  removeItem: (produitId: string) => Promise<void>;
  clear: () => Promise<void>;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [cart, setCart] = useState<Cart | null>(null);
  const [loading, setLoading] = useState(false);

  // Charge le panier à la connexion, le vide à la déconnexion
  useEffect(() => {
    if (!user) {
      setCart(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    cartService
      .getCart()
      .then((c) => {
        if (!cancelled) setCart(c);
      })
      .catch(() => {
        if (!cancelled) setCart(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  const refresh = useCallback(async () => {
    setCart(await cartService.getCart());
  }, []);

  const addToCart = useCallback(
    async (produitId: string, quantite = 1) => {
      if (!user) throw new ApiError("Connectez-vous pour ajouter un article au panier", 401);
      setCart(await cartService.addToCart(produitId, quantite));
    },
    [user],
  );

  const updateQuantity = useCallback(async (produitId: string, quantite: number) => {
    setCart(await cartService.updateCartItem(produitId, quantite));
  }, []);

  const removeItem = useCallback(async (produitId: string) => {
    setCart(await cartService.removeCartItem(produitId));
  }, []);

  const clear = useCallback(async () => {
    setCart(await cartService.clearCart());
  }, []);

  const value = useMemo<CartContextValue>(
    () => ({
      cart,
      count: cart?.nombreArticles ?? 0,
      loading,
      refresh,
      addToCart,
      updateQuantity,
      removeItem,
      clear,
    }),
    [cart, loading, refresh, addToCart, updateQuantity, removeItem, clear],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart doit être utilisé dans un <CartProvider>");
  return context;
}
