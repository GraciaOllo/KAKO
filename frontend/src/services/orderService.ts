import type { CreateOrdersPayload, Order, OrderStatus, Paginated } from "../types";
import { apiFetch } from "./api/client";

export interface OrderListParams {
  statut?: OrderStatus;
  page?: number;
  limit?: number;
}

const query = (params: OrderListParams): string => {
  const search = new URLSearchParams();
  if (params.statut) search.set("statut", params.statut);
  if (params.page) search.set("page", String(params.page));
  if (params.limit) search.set("limit", String(params.limit));
  const text = search.toString();
  return text ? `?${text}` : "";
};

// Valide le panier : crée une commande par vendeur
export const createOrders = (payload: CreateOrdersPayload) =>
  apiFetch<Order[]>("/orders", { method: "POST", body: payload });

export const getMyOrders = (params: OrderListParams = {}) =>
  apiFetch<Paginated<Order>>(`/orders/me${query(params)}`);

export const getMySales = (params: OrderListParams = {}) =>
  apiFetch<Paginated<Order>>(`/orders/sales${query(params)}`);

export const getOrder = (id: string) => apiFetch<Order>(`/orders/${id}`);

export const updateOrderStatus = (id: string, statut: "EXPEDIEE") =>
  apiFetch<Order>(`/orders/${id}/statut`, { method: "PATCH", body: { statut } });

export const confirmDelivery = (id: string, commentaire?: string) =>
  apiFetch<Order>(`/orders/${id}/confirmer-livraison`, { method: "PATCH", body: { commentaire } });

export const cancelOrder = (id: string) =>
  apiFetch<Order>(`/orders/${id}/annuler`, { method: "PATCH" });
