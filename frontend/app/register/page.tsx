
"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

type RegistrationForm = {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  phone: string;
  pincode: string;
};

export default function RegisterPage() {
  const router = useRouter();

  const [form, setForm] = useState<RegistrationForm>({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    phone: "",
    pincode: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const passwordRules = [
    {
      label: "At least 8 characters",
      valid: form.password.length >= 8,
    },
    {
      label: "One uppercase letter (A-Z)",
      valid: /[A-Z]/.test(form.password),
    },
    {
      label: "One lowercase letter (a-z)",
      valid: /[a-z]/.test(form.password),
    },
    {
      label: "One number (0-9)",
      valid: /\d/.test(form.password),
    },
    {
      label: "One special character (@, #, $, !)",
      valid: /[^A-Za-z0-9\s]/.test(form.password),
    },
  ];

  function update(field: keyof RegistrationForm, value: string) {
    setForm((previous) => ({ ...previous, [field]: value }));
    setError("");
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (isSubmitting) return;

    const name = form.name.trim().replace(/\s+/g, " ");
    const email = form.email.trim().toLowerCase();

    if (
      !name ||
      !email ||
      !form.password ||
      !form.confirmPassword ||
      !form.phone ||
      !form.pincode
    ) {
      setError("Please fill in all fields.");
      return;
    }

    if (
      name.length < 2 ||
      !/^[A-Za-z]+(?:[ '-][A-Za-z]+)*$/.test(name)
    ) {
      setError(
        "Please enter a valid full name using letters, spaces, hyphens, or apostrophes."
      );
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (
      passwordRules.some((rule) => !rule.valid) ||
      /\s/.test(form.password)
    ) {
      setError("Please meet all the password requirements.");
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (!/^\d{10}$/.test(form.phone)) {
      setError("Phone number must contain exactly 10 digits.");
      return;
    }

    if (!/^\d{6}$/.test(form.pincode)) {
      setError("PIN code must contain exactly 6 digits.");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name,
          email,
          password: form.password,
          phone: form.phone,
          pincode: form.pincode,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        setError(result.error || "Registration failed. Please try again.");
        return;
      }

      router.push(`/verify-otp?email=${encodeURIComponent(email)}`);
    } catch (err) {
      console.error("Registration request failed:", err);
      setError(
        "Unable to connect to the server. Please check your connection and try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  const inputClass =
    "w-full rounded-lg border border-white/15 bg-[#031810] px-4 py-3 text-sm text-white outline-none transition placeholder:text-gray-500 focus:border-[#dfbd6b] focus:ring-1 focus:ring-[#dfbd6b]/40";

  const passwordInputClass = `${inputClass} pr-16`;
  const labelClass = "mb-2 block text-sm";
  const requiredMark = <span className="text-[#dfbd6b]">*</span>;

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
            <Link href="/" className="transition hover:text-[#dfbd6b]">
              Home
            </Link>
            <Link href="/shop" className="transition hover:text-[#dfbd6b]">
              Shop
            </Link>
            <Link href="/login" className="transition hover:text-[#dfbd6b]">
              Login
            </Link>
          </div>
        </nav>
      </header>

      <section className="relative z-10 mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div className="hidden lg:block">
            <p className="text-xs font-semibold uppercase tracking-[0.35em] text-[#dfbd6b]">
              Welcome to GO-GREEN
            </p>

            <h1 className="mt-5 text-5xl font-bold leading-tight">
              Shop Naturally.
              <span className="mt-2 block text-[#dfbd6b]">
                Live Sustainably.
              </span>
            </h1>

            <p className="mt-5 max-w-md text-sm leading-7 text-white/75">
              Create your account to manage your profile, track orders, and
              enjoy shopping with GO-GREEN.
            </p>

            <div className="mt-8 space-y-4 text-sm text-white/80">
              <p>Manage your personal details</p>
              <p>Add your delivery address when needed</p>
              <p>Track your orders and delivery dates</p>
            </div>
          </div>

          <div className="mx-auto w-full max-w-xl rounded-2xl border border-[#dfbd6b]/30 bg-[#092016]/95 p-5 shadow-2xl backdrop-blur-md sm:p-8">
            <div className="mb-7 text-center">
              <p className="text-xs font-semibold tracking-[0.3em] text-[#dfbd6b]">
                GO-GREEN ACCOUNT
              </p>
              <h2 className="mt-3 text-3xl font-bold">Create Account</h2>
              <p className="mt-2 text-sm text-white/60">
                Enter your details to get started.
              </p>
            </div>

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div>
                <label htmlFor="name" className={labelClass}>
                  Full Name {requiredMark}
                </label>
                <input
                  id="name"
                  name="name"
                  className={inputClass}
                  placeholder="Enter your full name"
                  autoComplete="name"
                  value={form.name}
                  onChange={(e) => update("name", e.target.value)}
                  required
                />
              </div>

              <div>
                <label htmlFor="email" className={labelClass}>
                  Email Address {requiredMark}
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  className={inputClass}
                  placeholder="example@gmail.com"
                  autoComplete="email"
                  value={form.email}
                  onChange={(e) => update("email", e.target.value)}
                  required
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="password" className={labelClass}>
                    Password {requiredMark}
                  </label>

                  <div className="relative">
                    <input
                      id="password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      className={passwordInputClass}
                      placeholder="At least 8 characters"
                      autoComplete="new-password"
                      value={form.password}
                      onChange={(e) => update("password", e.target.value)}
                      required
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setShowPassword((previous) => !previous)
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#dfbd6b] hover:text-[#f1d98b]"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? "Hide" : "Show"}
                    </button>
                  </div>

                  <div className="mt-3 space-y-1.5" aria-live="polite">
                    <p className="mb-2 text-xs font-medium text-white/70">
                      Password must contain:
                    </p>

                    {passwordRules.map((rule) => (
                      <p
                        key={rule.label}
                        className={`flex items-center gap-2 text-xs ${
                          rule.valid ? "text-green-400" : "text-white/55"
                        }`}
                      >
                        <span aria-hidden="true">
                          {rule.valid ? "✓" : "○"}
                        </span>
                        {rule.label}
                      </p>
                    ))}

                    <p
                      className={`text-xs ${
                        !/\s/.test(form.password)
                          ? "text-green-400"
                          : "text-red-300"
                      }`}
                    >
                      <span aria-hidden="true">
                        {!/\s/.test(form.password) ? "✓" : "○"}
                      </span>{" "}
                      No spaces
                    </p>
                  </div>
                </div>

                <div>
                  <label htmlFor="confirmPassword" className={labelClass}>
                    Confirm Password {requiredMark}
                  </label>

                  <div className="relative">
                    <input
                      id="confirmPassword"
                      name="confirmPassword"
                      type={showConfirmPassword ? "text" : "password"}
                      className={passwordInputClass}
                      placeholder="Re-enter password"
                      autoComplete="new-password"
                      value={form.confirmPassword}
                      onChange={(e) =>
                        update("confirmPassword", e.target.value)
                      }
                      required
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setShowConfirmPassword((previous) => !previous)
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#dfbd6b] hover:text-[#f1d98b]"
                      aria-label={
                        showConfirmPassword
                          ? "Hide confirm password"
                          : "Show confirm password"
                      }
                    >
                      {showConfirmPassword ? "Hide" : "Show"}
                    </button>
                  </div>

                  {form.confirmPassword && (
                    <p
                      className={`mt-2 text-xs ${
                        form.password === form.confirmPassword
                          ? "text-green-400"
                          : "text-red-300"
                      }`}
                    >
                      {form.password === form.confirmPassword
                        ? "Passwords match."
                        : "Passwords do not match."}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="phone" className={labelClass}>
                    Phone Number {requiredMark}
                  </label>
                  <input
                    id="phone"
                    name="phone"
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    autoComplete="tel"
                    className={inputClass}
                    placeholder="10-digit number"
                    value={form.phone}
                    onChange={(e) =>
                      update("phone", e.target.value.replace(/\D/g, "").slice(0, 10))
                    }
                    required
                  />
                </div>

                <div>
                  <label htmlFor="pincode" className={labelClass}>
                    PIN Code {requiredMark}
                  </label>
                  <input
                    id="pincode"
                    name="pincode"
                    inputMode="numeric"
                    maxLength={6}
                    autoComplete="postal-code"
                    className={inputClass}
                    placeholder="6-digit PIN code"
                    value={form.pincode}
                    onChange={(e) =>
                      update("pincode", e.target.value.replace(/\D/g, "").slice(0, 6))
                    }
                    required
                  />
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
                disabled={isSubmitting}
                className="w-full rounded-full bg-[#dfbd6b] px-5 py-3.5 text-sm font-bold text-[#061810] transition hover:bg-[#f1d98b] disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-[#dfbd6b] focus:ring-offset-2 focus:ring-offset-[#092016]"
              >
                {isSubmitting ? "Sending OTP..." : "Create My Account"}
              </button>
            </form>

            <div className="mt-6 border-t border-white/10 pt-5 text-center">
              <p className="text-sm text-white/65">
                Already have an account?{" "}
                <Link
                  href="/login"
                  className="font-semibold text-[#dfbd6b] hover:underline"
                >
                  Login
                </Link>
              </p>
            </div>
          </div>
        </div>
      </section>

      <footer className="relative z-10 border-t border-white/10 px-4 py-5 text-center text-xs text-white/50">
        © GO-GREEN. Natural coir products, inspired by nature.
      </footer>
    </main>
  );
}
