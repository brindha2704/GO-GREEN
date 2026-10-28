
"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";

export default function ChangePasswordPage() {
  const router = useRouter();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!getCurrentUser()) router.replace("/login");
  }, [router]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!currentPassword || !newPassword || !confirmPassword) {
      setError("Please fill in all fields.");
      return;
    }

    if (newPassword.length < 8) {
      setError("New password must contain at least 8 characters.");
      return;
    }

    if (!/[A-Za-z]/.test(newPassword) || !/[0-9]/.test(newPassword)) {
      setError("Use at least one letter and one number in your password.");
      return;
    }

    if (newPassword === currentPassword) {
      setError("Your new password must be different from the current password.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("New password and confirmation do not match.");
      return;
    }

    setMessage(
      "Validation successful. Actual password updating will be enabled when the backend is connected."
    );
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
  }

  const inputClass =
    "w-full rounded-lg border border-white/20 bg-[#061810] p-3 text-white outline-none focus:border-[#dfbd6b]";

  return (
    <main className="min-h-screen bg-[#03150e] px-4 py-10 text-[#f5f0df]">
      <div className="mx-auto max-w-xl">
        <Link href="/account" className="text-sm text-[#dfbd6b]">
          ← My Account
        </Link>

        <h1 className="mt-6 text-3xl font-bold">Change Password</h1>
        <p className="mt-2 text-sm text-gray-300">
          Choose a strong password for your account.
        </p>

        <form
          onSubmit={handleSubmit}
          className="mt-6 space-y-5 rounded-2xl border border-white/15 bg-[#0b2419] p-6"
        >
          <div>
            <label className="mb-1 block text-sm">Current Password</label>
            <input
              required
              type="password"
              autoComplete="current-password"
              className={inputClass}
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
          </div>

          <div>
            <label className="mb-1 block text-sm">New Password</label>
            <input
              required
              type="password"
              minLength={8}
              autoComplete="new-password"
              className={inputClass}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
            <p className="mt-1 text-xs text-gray-400">
              At least 8 characters, including a letter and a number.
            </p>
          </div>

          <div>
            <label className="mb-1 block text-sm">Confirm New Password</label>
            <input
              required
              type="password"
              autoComplete="new-password"
              className={inputClass}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </div>

          {error && (
            <p role="alert" className="rounded-lg bg-red-950 p-3 text-sm text-red-200">
              {error}
            </p>
          )}

          {message && (
            <p role="status" className="rounded-lg bg-green-950 p-3 text-sm text-green-200">
              {message}
            </p>
          )}

          <button
            type="submit"
            className="w-full rounded-full bg-[#dfbd6b] p-3 font-semibold text-[#061810]"
          >
            Validate Password Change
          </button>
        </form>
      </div>
    </main>
  );
}
