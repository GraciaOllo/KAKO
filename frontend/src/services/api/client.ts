const apiBaseUrl: string = import.meta.env.VITE_API_URL ?? "http://localhost:3001/api";

// Adresse du serveur sans le suffixe /api : sert à afficher les images (/uploads/...)
const apiOrigin = apiBaseUrl.replace(/\/api\/?$/, "");

const TOKEN_KEY = "kako_token";
export const UNAUTHORIZED_EVENT = "kako:unauthorized";

export const tokenStorage = {
  get: (): string | null => localStorage.getItem(TOKEN_KEY),
  set: (token: string): void => localStorage.setItem(TOKEN_KEY, token),
  clear: (): void => localStorage.removeItem(TOKEN_KEY),
};

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
}

// Appel générique de l'API : JSON ou FormData, jeton ajouté automatiquement, erreurs normalisées
export async function apiFetch<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body } = options;
  const headers: Record<string, string> = {};
  const token = tokenStorage.get();
  if (token) headers.Authorization = `Bearer ${token}`;

  let payload: BodyInit | undefined;
  if (body instanceof FormData) {
    payload = body; // le navigateur ajoute lui-même le Content-Type multipart
  } else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }

  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl}${path}`, { method, headers, body: payload });
  } catch {
    throw new ApiError("Impossible de joindre le serveur. Vérifiez votre connexion.", 0);
  }

  const text = await response.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const message =
      typeof data === "object" && data !== null && "message" in data
        ? String((data as { message: unknown }).message)
        : "Une erreur est survenue";
    // Jeton expiré ou compte désactivé : la session est fermée côté application
    if (response.status === 401 && token) {
      tokenStorage.clear();
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
    }
    throw new ApiError(message, response.status);
  }

  return data as T;
}

// Chemin d'image renvoyé par l'API (/uploads/xxx.jpg) -> adresse complète
export function imageUrl(path?: string | null): string | null {
  if (!path) return null;
  return path.startsWith("http") ? path : `${apiOrigin}${path}`;
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Une erreur est survenue";
}

export { apiBaseUrl, apiOrigin };
