
"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";

type AdminAccount = {
  id: string;
  username: string;
  email: string;
  is_active: boolean;
  created_at: string;
};

export default function AdminAccountsPage() {
  const [accounts, setAccounts] = useState<AdminAccount[]>([]);
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadAccounts = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/admin/accounts", {
        credentials: "same-origin",
        cache: "no-store",
      });
      const result = await response.json().catch(() => ({}));

      if (response.status === 401) {
        window.location.href = "/admin/login";
        return;
      }

      if (!response.ok) {
        throw new Error(result.message || "Unable to load accounts.");
      }

      setAccounts(Array.isArray(result.accounts) ? result.accounts : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load accounts.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAccounts();
  }, [loadAccounts]);

  async function createAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCreating(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch("/api/admin/accounts", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, email, password }),
      });

      const result = await response.json().catch(() => ({}));

      if (response.status === 401) {
        window.location.href = "/admin/login";
        return;
      }

      if (!response.ok) {
        throw new Error(result.message || "Unable to create account.");
      }

      setMessage("Admin account created successfully.");
      setUsername("");
      setEmail("");
      setPassword("");
      await loadAccounts();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create account.");
    } finally {
      setCreating(false);
    }
  }

  async function toggleAccount(account: AdminAccount) {
    const action = account.is_active ? "disable" : "enable";

    if (!window.confirm(`Are you sure you want to ${action} ${account.username}?`)) {
      return;
    }

    setBusyId(account.id);
    setError("");
    setMessage("");

    try {
      const response = await fetch("/api/admin/accounts", {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: account.id,
          is_active: !account.is_active,
        }),
      });

      const result = await response.json().catch(() => ({}));

      if (response.status === 401) {
        window.location.href = "/admin/login";
        return;
      }

      if (!response.ok) {
        throw new Error(result.message || "Unable to update account.");
      }

      setMessage(result.message || "Account updated.");
      await loadAccounts();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update account.");
    } finally {
      setBusyId("");
    }
  }

  const filteredAccounts = accounts.filter((account) => {
    const query = search.trim().toLowerCase();
    return (
      account.username.toLowerCase().includes(query) ||
      account.email.toLowerCase().includes(query)
    );
  });

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#03170f] text-[#f5f0df]">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-cover bg-center"
        style={{
          backgroundImage:
            "url('/images/hero/Golden%20Coconut%20Palm%20Canopy.png')",
        }}
      />
      <div className="pointer-events-none fixed inset-0 z-0 bg-[#03170f]/80" />

      <div className="relative z-10 mx-auto max-w-7xl px-5 py-8 sm:px-8 lg:px-12">
        <header className="flex flex-col justify-between gap-5 border-b border-[#e4c56e]/25 pb-7 sm:flex-row sm:items-center">
          <div>
            <Link
              href="/admin/dashboard"
              className="text-sm text-[#e4c56e] transition hover:text-[#f0d98c]"
            >
              ← Back to Dashboard
            </Link>

            <div className="mt-6 flex items-center gap-4">
              <img
                src="/images/logo.png.jpeg"
                alt="Go-Green logo"
                className="h-14 w-14 rounded-xl border border-[#e4c56e]/20 bg-[#061810] object-contain p-1"
              />
              <div>
                <p className="text-xs font-bold tracking-[0.3em] text-[#e4c56e]">
                  GO-GREEN ADMINISTRATION
                </p>
                <h1 className="mt-2 text-3xl font-bold sm:text-4xl">
                  Admin Accounts
                </h1>
                <p className="mt-2 text-sm text-white/65">
                  Create and manage administrator accounts.
                </p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void loadAccounts()}
            disabled={loading}
            className="rounded-full bg-[#e4c56e] px-5 py-3 font-semibold text-[#172315] transition hover:bg-[#f0d98c] disabled:opacity-50"
          >
            {loading ? "Refreshing..." : "Refresh Accounts"}
          </button>
        </header>

        {error && (
          <p role="alert" className="mt-5 rounded-xl border border-red-400/30 bg-red-950/50 p-4 text-sm text-red-300">
            {error}
          </p>
        )}

        {message && (
          <p role="status" className="mt-5 rounded-xl border border-[#e4c56e]/25 bg-[#09291c]/90 p-4 text-sm text-[#e4c56e]">
            {message}
          </p>
        )}

        <section className="mt-8 grid gap-5 sm:grid-cols-3">
          {[
            { title: "Total Accounts", value: accounts.length },
            { title: "Active Accounts", value: accounts.filter((a) => a.is_active).length },
            { title: "Disabled Accounts", value: accounts.filter((a) => !a.is_active).length },
          ].map((stat) => (
            <article
              key={stat.title}
              className="rounded-2xl border border-[#e4c56e]/20 bg-[#08271b]/90 p-6 backdrop-blur-md"
            >
              <p className="text-sm text-white/60">{stat.title}</p>
              <p className="mt-3 text-3xl font-bold text-[#e4c56e]">
                {stat.value}
              </p>
            </article>
          ))}
        </section>

        <section className="mt-8 rounded-2xl border border-[#e4c56e]/20 bg-[#08271b]/95 p-5 sm:p-8">
          <p className="text-xs font-bold tracking-[0.25em] text-[#e4c56e]">
            NEW ADMINISTRATOR
          </p>
          <h2 className="mt-2 text-2xl font-bold">Create Admin Account</h2>
          <p className="mt-2 text-sm text-white/60">
            Use a unique username and email, and a strong password of at least 12 characters.
          </p>

          <form onSubmit={createAccount} className="mt-6 grid gap-5 md:grid-cols-2">
            <div>
              <label htmlFor="username" className="mb-2 block text-sm">
                Username
              </label>
              <input
                id="username"
                required
                minLength={3}
                maxLength={40}
                pattern="[a-zA-Z0-9_.-]+"
                autoComplete="off"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                placeholder="e.g. store_manager"
                className="w-full rounded-xl border border-[#e4c56e]/20 bg-[#031b12] px-4 py-3 outline-none focus:border-[#e4c56e]"
              />
            </div>

            <div>
              <label htmlFor="email" className="mb-2 block text-sm">
                Email address
              </label>
              <input
                id="email"
                type="email"
                required
                maxLength={254}
                autoComplete="off"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="admin@example.com"
                className="w-full rounded-xl border border-[#e4c56e]/20 bg-[#031b12] px-4 py-3 outline-none focus:border-[#e4c56e]"
              />
            </div>

            <div className="md:col-span-2">
              <label htmlFor="password" className="mb-2 block text-sm">
                Temporary password
              </label>
              <input
                id="password"
                type="password"
                required
                minLength={12}
                maxLength={128}
                autoComplete="new-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="At least 12 characters"
                className="w-full rounded-xl border border-[#e4c56e]/20 bg-[#031b12] px-4 py-3 outline-none focus:border-[#e4c56e]"
              />
            </div>

            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={creating}
                className="rounded-full bg-[#e4c56e] px-7 py-3 font-bold text-[#172315] transition hover:bg-[#f0d98c] disabled:opacity-50"
              >
                {creating ? "Creating Account..." : "Create Admin Account"}
              </button>
            </div>
          </form>
        </section>

        <section className="mt-8 rounded-2xl border border-[#e4c56e]/20 bg-[#08271b]/95 p-5 sm:p-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-2xl font-bold">Registered Administrators</h2>
              <p className="mt-2 text-sm text-white/60">
                {filteredAccounts.length} account(s) shown
              </p>
            </div>

            <input
              type="search"
              aria-label="Search admin accounts"
              placeholder="Search username or email"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="w-full rounded-xl border border-[#e4c56e]/20 bg-[#031b12] px-4 py-3 outline-none focus:border-[#e4c56e] sm:max-w-sm"
            />
          </div>

          {loading ? (
            <p className="py-12 text-center text-white/60">Loading accounts...</p>
          ) : filteredAccounts.length === 0 ? (
            <p className="py-12 text-center text-white/60">
              No admin accounts found.
            </p>
          ) : (
            <div className="mt-6 overflow-x-auto">
              <table className="w-full min-w-[650px] text-left text-sm">
                <thead>
                  <tr className="border-b border-[#e4c56e]/20 text-xs uppercase tracking-wider text-white/55">
                    <th className="px-4 py-4">Administrator</th>
                    <th className="px-4 py-4">Created</th>
                    <th className="px-4 py-4">Status</th>
                    <th className="px-4 py-4">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAccounts.map((account) => (
                    <tr key={account.id} className="border-b border-white/10 last:border-0">
                      <td className="px-4 py-5">
                        <p className="font-semibold text-[#e4c56e]">
                          {account.username}
                        </p>
                        <p className="mt-1 text-white/60">{account.email}</p>
                      </td>
                      <td className="px-4 py-5 text-white/65">
                        {new Date(account.created_at).toLocaleDateString("en-IN")}
                      </td>
                      <td className="px-4 py-5">
                        <span
                          className={`rounded-full px-3 py-1 text-xs ${
                            account.is_active
                              ? "border border-emerald-400/30 bg-emerald-950/50 text-emerald-300"
                              : "border border-red-400/30 bg-red-950/40 text-red-300"
                          }`}
                        >
                          {account.is_active ? "Active" : "Disabled"}
                        </span>
                      </td>
                      <td className="px-4 py-5">
                        <button
                          type="button"
                          disabled={busyId === account.id}
                          onClick={() => void toggleAccount(account)}
                          className="rounded-full border border-[#e4c56e]/30 px-4 py-2 text-xs font-semibold text-[#e4c56e] transition hover:bg-[#e4c56e]/10 disabled:opacity-50"
                        >
                          {busyId === account.id
                            ? "Updating..."
                            : account.is_active
                              ? "Disable"
                              : "Enable"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <footer className="py-8 text-center text-xs tracking-wide text-white/40">
          GO-GREEN · ADMIN ACCOUNT MANAGEMENT
        </footer>
      </div>
    </main>
  );
}
