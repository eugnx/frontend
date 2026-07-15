"use client";

import { createContext, useContext, useEffect, useState } from "react";

import { apiFetch, ApiError } from "@/lib/api";
import {
  AuthResponse,
  AuthUser,
  Credentials,
  RegistrationData,
} from "@/lib/auth";

type AuthContextValue = {
  initialized: boolean;
  isAuthenticated: boolean;
  user: AuthUser | null;
  login: (credentials: Credentials) => Promise<void>;
  register: (data: RegistrationData) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [initialized, setInitialized] = useState(false);

  const login = async (credentials: Credentials) => {
    const response = await apiFetch<AuthResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify(credentials),
    });
    setUser(response.user);
  };

  const register = async (data: RegistrationData) => {
    const response = await apiFetch<AuthResponse>("/auth/register", {
      method: "POST",
      body: JSON.stringify(data),
    });
    setUser(response.user);
  };

  const refreshProfile = async () => {
    const nextUser = await apiFetch<AuthUser>("/auth/me", {
      method: "GET",
    });
    setUser(nextUser);
  };

  const logout = async () => {
    try {
      await apiFetch<void>("/auth/logout", {
        method: "POST",
      });
    } finally {
      setUser(null);
    }
  };

  useEffect(() => {
    let isActive = true;

    const bootstrapSession = async () => {
      try {
        const nextUser = await apiFetch<AuthUser>("/auth/me", {
          method: "GET",
        });

        if (isActive) {
          setUser(nextUser);
        }
      } catch (error) {
        if (!(error instanceof ApiError) || error.status !== 401) {
          throw error;
        }

        if (isActive) {
          setUser(null);
        }
      } finally {
        if (isActive) {
          setInitialized(true);
        }
      }
    };

    void bootstrapSession();

    return () => {
      isActive = false;
    };
  }, []);

  const value: AuthContextValue = {
    initialized,
    isAuthenticated: user !== null,
    user,
    login,
    register,
    logout,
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
