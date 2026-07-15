"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { useAuth } from "@/components/auth-provider";
import { apiFetch, ApiError } from "@/lib/api";
import type { AuthUser } from "@/lib/auth";

export function DashboardShell() {
  const router = useRouter();
  const { token, user, logout, refreshProfile } = useAuth();
  const [profile, setProfile] = useState<AuthUser | null>(user);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    let isActive = true;

    const loadProfile = async () => {
      if (!token) {
        return;
      }

      setIsLoading(true);
      setError(null);

      try {
        const me = await apiFetch<AuthUser>("/auth/me", {
          method: "GET",
          token,
        });

        if (isActive) {
          setProfile(me);
          await refreshProfile();
        }
      } catch (loadError) {
        if (loadError instanceof ApiError && loadError.status === 401) {
          logout();
          router.replace("/login");
          return;
        }

        if (isActive) {
          setError("We couldn't load your profile right now.");
        }
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    };

    void loadProfile();

    return () => {
      isActive = false;
    };
  }, [logout, refreshProfile, router, token]);

  const handleLogout = () => {
    logout();
    router.replace("/login");
  };

  return (
    <main className="dashboard-shell">
      <section className="dashboard-panel">
        <header className="dashboard-header">
          <div>
            <p className="eyebrow">Protected dashboard</p>
            <h1>Welcome back{profile ? `, ${profile.name}` : ""}.</h1>
            <p className="dashboard-copy">
              Your frontend auth flow is connected to the Spring Boot backend
              and ready for task features in Phase 5.
            </p>
          </div>

          <button className="ghost-button" onClick={handleLogout} type="button">
            Logout
          </button>
        </header>

        <div className="dashboard-grid">
          <article className="dashboard-card">
            <span>Session</span>
            <strong>{token ? "Authenticated" : "Signed out"}</strong>
            <p>
              JWT auth is stored client-side so protected pages can reuse your
              session between refreshes.
            </p>
          </article>

          <article className="dashboard-card">
            <span>Profile</span>
            <strong>{profile?.email ?? "Loading profile"}</strong>
            <p>
              {isLoading
                ? "Refreshing your account details from /api/auth/me."
                : "Your profile comes directly from the protected backend endpoint."}
            </p>
          </article>

          <article className="dashboard-card">
            <span>Next step</span>
            <strong>Task workspace</strong>
            <p>
              Phase 5 can now read your JWT and connect task CRUD screens to the
              `/api/tasks` endpoints.
            </p>
          </article>
        </div>

        <section className="profile-panel">
          <div>
            <p className="command-label">Current user</p>
            <code>{profile ? JSON.stringify(profile, null, 2) : "Loading..."}</code>
          </div>
          <div>
            <p className="command-label">Useful routes</p>
            <div className="link-row">
              <Link href="/register">Register</Link>
              <Link href="/login">Login</Link>
            </div>
          </div>
        </section>

        {error ? <p className="form-error">{error}</p> : null}
      </section>
    </main>
  );
}
