import type { Cart } from "../types";
import { apiFetch } from "./api/client";

export const getCart = () => apiFetch<Cart>("/cart");

export const addToCart = (produitId: string, quantite = 1) =>
  apiFetch<Cart>("/cart/items", { method: "POST", body: { produitId, quantite } });

export const updateCartItem = (produitId: string, quantite: number) =>
  apiFetch<Cart>(`/cart/items/${produitId}`, { method: "PATCH", body: { quantite } });

export const removeCartItem = (produitId: string) =>
  apiFetch<Cart>(`/cart/items/${produitId}`, { method: "DELETE" });

export const clearCart = () => apiFetch<Cart>("/cart", { method: "DELETE" });
