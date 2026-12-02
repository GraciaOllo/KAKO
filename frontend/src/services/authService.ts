import type {
  AuthResponse,
  LoginPayload,
  ProfilePayload,
  RegisterPayload,
  User,
} from "../types";
import { apiFetch } from "./api/client";

export const register = (payload: RegisterPayload) =>
  apiFetch<AuthResponse>("/auth/register", { method: "POST", body: payload });

export const login = (payload: LoginPayload) =>
  apiFetch<AuthResponse>("/auth/login", { method: "POST", body: payload });

export const fetchMe = () => apiFetch<{ user: User }>("/auth/me").then((r) => r.user);

export const updateProfile = (payload: ProfilePayload) =>
  apiFetch<{ user: User }>("/users/me", { method: "PATCH", body: payload }).then((r) => r.user);

export const changePassword = (ancienMotDePasse: string, nouveauMotDePasse: string) =>
  apiFetch<{ message: string }>("/users/me/password", {
    method: "PATCH",
    body: { ancienMotDePasse, nouveauMotDePasse },
  });
