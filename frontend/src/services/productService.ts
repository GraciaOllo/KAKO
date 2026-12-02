import type { Category, Paginated, Product, ProductFilters, ProductStatus } from "../types";
import { apiFetch } from "./api/client";

const toQuery = (params: Record<string, string | number | undefined>): string => {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : "";
};

// ---------- Catalogue public ----------

export const listProducts = (filters: ProductFilters = {}) =>
  apiFetch<Paginated<Product>>(`/products${toQuery({ ...filters })}`);

export const getProduct = (id: string) => apiFetch<Product>(`/products/${id}`);

export const listCategories = (tree = true) =>
  apiFetch<Category[]>(`/categories${tree ? "?arbre=true" : ""}`);

// ---------- Espace vendeur ----------

export const getMyProducts = (params: { statut?: ProductStatus; page?: number; limit?: number } = {}) =>
  apiFetch<Paginated<Product>>(`/products/me${toQuery({ ...params })}`);

export const getMyProduct = (id: string) => apiFetch<Product>(`/products/me/${id}`);

/** `form` : FormData (titre, description, prix, etat, categorie, quantite, ville, statut, images[]) */
export const createProduct = (form: FormData) => apiFetch<Product>("/products", { method: "POST", body: form });

/** idem + `supprimerImages` (chemins à retirer, champ répété) */
export const updateProduct = (id: string, form: FormData) =>
  apiFetch<Product>(`/products/${id}`, { method: "PATCH", body: form });

export const changeProductStatus = (id: string, statut: "BROUILLON" | "PUBLIE" | "VENDU") =>
  apiFetch<Product>(`/products/${id}/statut`, { method: "PATCH", body: { statut } });

export const deleteProduct = (id: string) => apiFetch<null>(`/products/${id}`, { method: "DELETE" });

// ---------- Modération (administrateur) ----------

export const adminListProducts = (params: { statut?: ProductStatus; q?: string; page?: number; limit?: number } = {}) =>
  apiFetch<Paginated<Product>>(`/products/admin/all${toQuery({ ...params })}`);

export const moderateProduct = (id: string, statut: "SUSPENDU" | "PUBLIE", motif?: string) =>
  apiFetch<Product>(`/products/${id}/moderation`, { method: "PATCH", body: { statut, motif } });
