"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";

import { useAuth } from "@/components/auth-provider";

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const { initialized, isAuthenticated } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!initialized) {
      return;
    }

    if (!isAuthenticated) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    }
  }, [initialized, isAuthenticated, pathname, router]);

  if (!initialized || !isAuthenticated) {
    return (
      <main className="auth-shell">
        <section className="auth-panel auth-panel--compact">
          <p className="eyebrow">Checking session</p>
          <h1>Loading your workspace...</h1>
          <p className="auth-copy">
            We&apos;re confirming your sign-in status before opening the
            dashboard.
          </p>
        </section>
      </main>
    );
  }

  return <>{children}</>;
}
