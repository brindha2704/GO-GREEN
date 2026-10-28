
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function AdminGuard({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [checking, setChecking] = useState(true);
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    let active = true;

    async function checkSession() {
      try {
        const response = await fetch("/api/admin/session", {
          cache: "no-store",
          credentials: "same-origin",
        });

        if (!active) return;

        if (response.ok) {
          setAuthorized(true);
        } else {
          router.replace("/admin/login");
        }
      } catch (error) {
        console.error("Admin session check failed:", error);
        if (active) {
          setAuthorized(false);
        }
      } finally {
        if (active) setChecking(false);
      }
    }

    checkSession();

    return () => {
      active = false;
    };
  }, [router]);

  if (checking) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#061b12] text-white">
        Checking admin session...
      </main>
    );
  }

  if (!authorized) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#061b12] text-white">
        Redirecting to admin login...
      </main>
    );
  }

  return <>{children}</>;
}
