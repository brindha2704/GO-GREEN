
"use client";

import Image from "next/image";
import Link from "next/link";
import { Suspense, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const supabase =
  supabaseUrl && supabaseAnonKey
    ? createClient(supabaseUrl, supabaseAnonKey)
    : null;

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const inputClass =
    "w-full rounded-lg border border-white/15 bg-[#031810] px-4 py-3 text-sm text-white outline-none transition placeholder:text-gray-500 focus:border-[#dfbd6b] focus:ring-1 focus:ring-[#dfbd6b]/40";

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    const cleanName = name.trim().replace(/\s+/g, " ");

    if (!cleanName || !password) {
      setError("Please enter your registered name and password.");
      return;
    }

    if (!supabase) {
      setError(
        "Supabase configuration is missing. Check frontend/.env.local."
      );
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/auth/login-by-name", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: cleanName,
          password,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        setError(result.error ?? "Login failed. Please try again.");
        return;
      }

      if (!result.session?.access_token || !result.session?.refresh_token) {
        setError("Login response did not contain a valid session.");
        return;
      }

      const { error: sessionError } = await supabase.auth.setSession({
        access_token: result.session.access_token,
        refresh_token: result.session.refresh_token,
      });

      if (sessionError) {
        console.error("Save session error:", sessionError.message);
        setError("Login succeeded, but the session could not be saved.");
        return;
      }

      const next = searchParams.get("next");
      const destination =
        next === "payment" ? "/payment" : "/shop";

      router.replace(destination);
      router.refresh();
    } catch (err) {
      console.error("Login request failed:", err);
      setError("Unable to connect to the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#03150e] text-[#f5f0df]">
      <div className="fixed inset-0">
        <Image
          src="/images/hero/Golden Coconut Palm Canopy.png"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-[#03150e]/85" />
      </div>

      <header className="relative z-20 border-b border-white/10 bg-[#03150e]/90 backdrop-blur-md">
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2">
            <Image
              src="/images/logo.png.jpeg"
              alt="GO-GREEN logo"
              width={40}
              height={40}
              className="h-10 w-10 object-contain"
            />
            <span className="text-lg font-bold text-[#e4c56e]">
              GoGreen
            </span>
          </Link>

          <div className="flex items-center gap-5 text-xs sm:gap-6 sm:text-sm">
            <Link href="/" className="hover:text-[#dfbd6b]">
              Home
            </Link>
            <Link href="/shop" className="hover:text-[#dfbd6b]">
              Shop
            </Link>
            <Link href="/register" className="hover:text-[#dfbd6b]">
              Register
            </Link>
          </div>
        </nav>
      </header>

      <section className="relative z-10 flex min-h-[calc(100vh-145px)] items-center justify-center px-4 py-12 sm:px-6">
        <div className="w-full max-w-md rounded-2xl border border-[#dfbd6b]/30 bg-[#092016]/95 p-6 shadow-2xl backdrop-blur-md sm:p-9">
          <div className="mb-7 text-center">
            <p className="text-xs font-semibold tracking-[0.3em] text-[#dfbd6b]">
              WELCOME BACK
            </p>

            <h1 className="mt-3 text-3xl font-bold">
              Login to GO-GREEN
            </h1>

            <p className="mt-3 text-sm leading-6 text-white/65">
              Sign in with your registered name and password.
            </p>
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <div>
              <label htmlFor="name" className="mb-2 block text-sm">
                Registered Name *
              </label>

              <input
                id="name"
                name="name"
                type="text"
                autoComplete="username"
                className={inputClass}
                placeholder="Enter your registered name"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setError("");
                }}
                required
              />
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between gap-3">
                <label htmlFor="password" className="block text-sm">
                  Password *
                </label>

                <Link
                  href="/forgot-password"
                  className="text-xs font-medium text-[#dfbd6b] hover:underline"
                >
                  Forgot Password?
                </Link>
              </div>

              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  className={`${inputClass} pr-16`}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setError("");
                  }}
                  required
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((previous) => !previous)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#dfbd6b] hover:text-[#f1d98b]"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-lg border border-red-400/30 bg-red-950/40 p-3 text-sm text-red-200"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-full bg-[#dfbd6b] px-5 py-3.5 text-sm font-bold text-[#061810] transition hover:bg-[#f1d98b] focus:outline-none focus:ring-2 focus:ring-[#dfbd6b] focus:ring-offset-2 focus:ring-offset-[#092016] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Logging in..." : "Login"}
            </button>
          </form>

          <div className="mt-6 border-t border-white/10 pt-5 text-center">
            <p className="text-sm text-white/65">
              Don&apos;t have an account?{" "}
              <Link
                href="/register"
                className="font-semibold text-[#dfbd6b] hover:underline"
              >
                Create Account
              </Link>
            </p>
          </div>

          <p className="mt-5 text-center text-xs leading-5 text-white/45">
            Secure authentication powered by Supabase.
          </p>
        </div>
      </section>

      <footer className="relative z-10 border-t border-white/10 px-4 py-5 text-center text-xs text-white/50">
        © GO-GREEN. Natural coir products, inspired by nature.
      </footer>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-[#03150e] text-[#f5f0df]">
          Loading login page...
        </main>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
