import type { AdminStats, Order, Paginated, Role, User, UserFilters } from "../types";

export interface EscrowSummary {
  enAttente: Order[];
  securise: { montant: number; nombre: number };
  libere: { montant: number; nombre: number };
  rembourse: { montant: number; nombre: number };
}
import { apiFetch } from "./api/client";

export const getStats = () => apiFetch<AdminStats>("/admin/stats");

export const getEscrowSummary = () => apiFetch<EscrowSummary>("/admin/orders/escrow");

export const releaseEscrow = (id: string, commentaire?: string) =>
  apiFetch<Order>(`/admin/orders/${id}/liberer`, { method: "PATCH", body: { commentaire } });

export const refundEscrow = (id: string, commentaire?: string) =>
  apiFetch<Order>(`/admin/orders/${id}/rembourser`, { method: "PATCH", body: { commentaire } });

export const listUsers = (filters: UserFilters = {}) => {
  const search = new URLSearchParams();
  if (filters.q) search.set("q", filters.q);
  if (filters.role) search.set("role", filters.role);
  if (filters.page) search.set("page", String(filters.page));
  if (filters.limit) search.set("limit", String(filters.limit));
  const text = search.toString();
  return apiFetch<Paginated<User>>(`/users${text ? `?${text}` : ""}`);
};

export const setUserRole = (id: string, role: Role) =>
  apiFetch<{ user: User }>(`/users/${id}/role`, { method: "PATCH", body: { role } }).then((r) => r.user);

export const setUserActive = (id: string, actif: boolean) =>
  apiFetch<{ user: User }>(`/users/${id}/actif`, { method: "PATCH", body: { actif } }).then((r) => r.user);
