"use client";

import {
  createContext,
  useContext,
  useSyncExternalStore,
} from "react";

import { apiFetch, ApiError } from "@/lib/api";
import {
  AUTH_STORAGE_KEY,
  AuthResponse,
  AuthUser,
  Credentials,
  isStoredAuthValid,
  RegistrationData,
  StoredAuth,
} from "@/lib/auth";

type AuthContextValue = {
  initialized: boolean;
  isAuthenticated: boolean;
  token: string | null;
  user: AuthUser | null;
  login: (credentials: Credentials) => Promise<void>;
  register: (data: RegistrationData) => Promise<void>;
  logout: () => void;
  refreshProfile: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);
const AUTH_CHANGE_EVENT = "taskflow-auth-change";

function toStoredAuth(auth: AuthResponse): StoredAuth {
  return {
    ...auth,
    issuedAt: Date.now(),
  };
}

function readStoredAuth(): StoredAuth | null {
  if (typeof window === "undefined") {
    return null;
  }

  const rawAuth = window.localStorage.getItem(AUTH_STORAGE_KEY);
  if (!rawAuth) {
    return null;
  }

  try {
    const parsedAuth = JSON.parse(rawAuth) as StoredAuth;
    if (isStoredAuthValid(parsedAuth)) {
      return parsedAuth;
    }
  } catch {
    return null;
  }

  window.localStorage.removeItem(AUTH_STORAGE_KEY);
  return null;
}

function subscribeToAuth(onStoreChange: () => void) {
  if (typeof window === "undefined") {
    return () => undefined;
  }

  const handleStorage = (event: StorageEvent) => {
    if (!event.key || event.key === AUTH_STORAGE_KEY) {
      onStoreChange();
    }
  };

  const handleAuthChange = () => {
    onStoreChange();
  };

  window.addEventListener("storage", handleStorage);
  window.addEventListener(AUTH_CHANGE_EVENT, handleAuthChange);

  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(AUTH_CHANGE_EVENT, handleAuthChange);
  };
}

function notifyAuthChange() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const auth = useSyncExternalStore(
    subscribeToAuth,
    readStoredAuth,
    () => null,
  );

  const persistAuth = (response: AuthResponse) => {
    const nextAuth = toStoredAuth(response);
    window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(nextAuth));
    notifyAuthChange();
  };

  const clearAuth = () => {
    window.localStorage.removeItem(AUTH_STORAGE_KEY);
    notifyAuthChange();
  };

  const login = async (credentials: Credentials) => {
    const response = await apiFetch<AuthResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify(credentials),
    });
    persistAuth(response);
  };

  const register = async (data: RegistrationData) => {
    const response = await apiFetch<AuthResponse>("/auth/register", {
      method: "POST",
      body: JSON.stringify(data),
    });
    persistAuth(response);
  };

  const refreshProfile = async () => {
    if (!auth?.token) {
      return;
    }

      try {
        const user = await apiFetch<AuthUser>("/auth/me", {
          method: "GET",
          token: auth.token,
        });

      const updatedAuth: StoredAuth = { ...auth, user };
      window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(updatedAuth));
      notifyAuthChange();
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        clearAuth();
        return;
      }
      throw error;
    }
  };

  const value: AuthContextValue = {
    initialized: true,
    isAuthenticated: Boolean(auth?.token),
    token: auth?.token ?? null,
    user: auth?.user ?? null,
    login,
    register,
    logout: clearAuth,
    refreshProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider.");
  }

  return context;
}
