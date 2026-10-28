
"use client";

import { Suspense, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

function VerifyOtpForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const email = (searchParams.get("email") ?? "").trim().toLowerCase();

  const [otp, setOtp] = useState("");
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"error" | "success">("error");
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");

    if (isLoading) return;

    if (!email) {
      setMessageType("error");
      setMessage("Email is missing. Please register again.");
      return;
    }

    if (!/^\d{6}$/.test(otp)) {
      setMessageType("error");
      setMessage("Enter the complete six-digit OTP.");
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp }),
      });

      const result = await response.json();

      if (!response.ok) {
        setMessageType("error");
        setMessage(result.error ?? "OTP verification failed. Try again.");
        return;
      }

      setMessageType("success");
      setMessage("Email verified successfully! Redirecting to login...");

      window.setTimeout(() => {
        router.replace("/login?verified=1");
      }, 1200);
    } catch (error) {
      console.error("OTP verification request failed:", error);
      setMessageType("error");
      setMessage("Unable to connect to the server. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#03150e] px-4 text-[#f5f0df]">
      <section className="w-full max-w-md rounded-2xl border border-[#dfbd6b]/30 bg-[#092016] p-6 shadow-2xl sm:p-8">
        <p className="text-center text-xs font-semibold tracking-[0.3em] text-[#dfbd6b]">
          GO-GREEN SHOP
        </p>

        <h1 className="mt-4 text-center text-3xl font-bold">
          Verify Your Email
        </h1>

        <p className="mt-3 break-all text-center text-sm text-white/70">
          Enter the six-digit code sent to{" "}
          <span className="font-medium text-[#dfbd6b]">
            {email || "your email address"}
          </span>.
        </p>

        <form onSubmit={handleSubmit} className="mt-7 space-y-5">
          <div>
            <label htmlFor="otp" className="mb-2 block text-sm">
              Verification code
            </label>

            <input
              id="otp"
              name="otp"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={otp}
              onChange={(event) => {
                setOtp(event.target.value.replace(/\D/g, "").slice(0, 6));
                setMessage("");
              }}
              placeholder="Enter 6-digit OTP"
              required
              disabled={isLoading}
              className="w-full rounded-lg border border-white/15 bg-[#031810] px-4 py-3 text-center text-lg tracking-[0.5em] text-white outline-none focus:border-[#dfbd6b] disabled:opacity-60"
            />
          </div>

          {message && (
            <p
              role="status"
              aria-live="polite"
              className={`rounded-lg border p-3 text-sm ${
                messageType === "success"
                  ? "border-green-400/30 bg-green-950/30 text-green-300"
                  : "border-red-400/30 bg-red-950/30 text-red-300"
              }`}
            >
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={isLoading || otp.length !== 6 || !email}
            className="w-full rounded-full bg-[#dfbd6b] px-5 py-3 font-bold text-[#061810] transition hover:bg-[#f1d98b] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isLoading ? "Verifying..." : "Verify OTP"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-white/65">
          Already verified?{" "}
          <Link
            href="/login"
            className="font-semibold text-[#dfbd6b] hover:underline"
          >
            Login
          </Link>
        </p>

        <p className="mt-5 text-center text-xs leading-5 text-white/45">
          Your verification code expires in 5 minutes.
        </p>
      </section>
    </main>
  );
}

export default function VerifyOtpPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-[#03150e] text-white">
          Loading verification...
        </main>
      }
    >
      <VerifyOtpForm />
    </Suspense>
  );
}
