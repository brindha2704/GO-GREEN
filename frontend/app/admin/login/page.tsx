
"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function AdminLoginPage() {
  const router = useRouter();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "same-origin",
        cache: "no-store",
        body: JSON.stringify({ username, password }),
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        setError(
          result.message ||
            `Login failed with HTTP ${response.status}.`
        );
        return;
      }

      router.replace("/admin");
      router.refresh();
    } catch (error) {
      console.error("Admin login request failed:", error);
      setError(
        "Cannot reach the login API. Check the terminal and try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#03150e] px-4 text-[#f5f0df]">
      <section className="w-full max-w-md rounded-2xl border border-[#e4c56e]/30 bg-[#061810] p-8 shadow-2xl">
        <Link
          href="/"
          className="text-sm font-bold tracking-[0.2em] text-[#e4c56e]"
        >
          GO-GREEN
        </Link>

        <p className="mt-8 text-xs font-bold uppercase tracking-[0.2em] text-[#e4c56e]">
          Administration
        </p>

        <h1 className="mt-2 text-3xl font-bold">Admin Login</h1>

        <p className="mt-2 text-sm text-white/60">
          Sign in to manage your Go Green store.
        </p>

        <form onSubmit={handleLogin} className="mt-8 space-y-5">
          <div>
            <label htmlFor="username" className="mb-2 block text-sm">
              Admin username
            </label>

            <input
              id="username"
              type="text"
              autoComplete="username"
              required
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              placeholder="Enter admin username"
              className="w-full rounded-lg border border-white/15 bg-[#03150e] px-4 py-3 text-[#f5f0df] outline-none focus:border-[#e4c56e]"
            />
          </div>

          <div>
            <label htmlFor="password" className="mb-2 block text-sm">
              Password
            </label>

            <input
              id="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter your password"
              className="w-full rounded-lg border border-white/15 bg-[#03150e] px-4 py-3 text-[#f5f0df] outline-none focus:border-[#e4c56e]"
            />
          </div>

          {error && (
            <p role="alert" className="text-sm text-red-400">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-[#e4c56e] px-4 py-3 font-bold text-[#172315] hover:bg-[#f0d98c] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-white/40">
          Authorized administrators only
        </p>
      </section>
    </main>
  );
}
