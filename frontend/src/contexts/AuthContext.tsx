import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { tokenStorage, UNAUTHORIZED_EVENT } from "../services/api/client";
import * as authService from "../services/authService";
import type { LoginPayload, RegisterPayload, User } from "../types";

interface AuthContextValue {
  user: User | null;
  /** vrai tant qu'on vérifie la session enregistrée au chargement de l'application */
  loading: boolean;
  login: (payload: LoginPayload) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => void;
  /** remplace l'utilisateur en mémoire (après modification du profil) */
  updateUser: (user: User) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(() => tokenStorage.get() !== null);

  // Au chargement : si un jeton est enregistré, on récupère l'utilisateur correspondant
  useEffect(() => {
    if (!tokenStorage.get()) return;
    let cancelled = false;
    authService
      .fetchMe()
      .then((me) => {
        if (!cancelled) setUser(me);
      })
      .catch(() => tokenStorage.clear())
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Jeton expiré ou compte désactivé détecté par n'importe quel appel API
  useEffect(() => {
    const onUnauthorized = () => setUser(null);
    window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
  }, []);

  const login = useCallback(async (payload: LoginPayload) => {
    const { token, user: loggedIn } = await authService.login(payload);
    tokenStorage.set(token);
    setUser(loggedIn);
  }, []);

  const register = useCallback(async (payload: RegisterPayload) => {
    const { token, user: created } = await authService.register(payload);
    tokenStorage.set(token);
    setUser(created);
  }, []);

  const logout = useCallback(() => {
    tokenStorage.clear();
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ user, loading, login, register, logout, updateUser: setUser }),
    [user, loading, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth doit être utilisé dans un <AuthProvider>");
  return context;
}
