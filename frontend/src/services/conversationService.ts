import { apiFetch } from "./api/client";

export interface ConversationUser {
  _id: string;
  nom: string;
}

export interface ConversationProduct {
  _id: string;
  titre: string;
  prix: number;
  images: string[];
  statut: string;
}

export interface ConversationMessage {
  _id: string;
  expediteur: ConversationUser | string;
  texte: string;
  propositionPrix?: number;
  createdAt: string;
}

export interface Conversation {
  _id: string;
  produit: ConversationProduct;
  acheteur: ConversationUser;
  vendeur: ConversationUser;
  messages: ConversationMessage[];
  updatedAt: string;
  unreadCount?: number;
}

export interface MessagePayload {
  texte?: string;
  propositionPrix?: number;
}

export const listConversations = () => apiFetch<Conversation[]>("/conversations");

export const startConversation = (produitId: string) =>
  apiFetch<Conversation>("/conversations", { method: "POST", body: { produitId } });

export const getConversation = (id: string) =>
  apiFetch<Conversation>(`/conversations/${id}`);

export const sendMessage = (id: string, payload: MessagePayload) =>
  apiFetch<Conversation>(`/conversations/${id}/messages`, { method: "POST", body: payload });
