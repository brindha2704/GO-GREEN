
"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type AdminAccount = {
  id: string;
  username: string;
  email: string;
  is_active: boolean;
  created_at: string;
};

export default function AdminAccountsPage() {
  const router = useRouter();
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
        router.push("/admin/login");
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
  }, [router]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadAccounts();
    }, 0);

    return () => window.clearTimeout(timeoutId);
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
        router.push("/admin/login");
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
        router.push("/admin/login");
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
    <main className="min-h-screen w-full overflow-x-hidden bg-[#f7f8f8] text-[#20272b]">
      <header className="flex min-h-[104px] flex-col justify-center gap-4 border-b border-[#dce2e4] bg-white px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-10">
        <div>
          <p className="text-[13px] font-medium uppercase tracking-wide text-[#8a9397]">
            Administration / Accounts
          </p>
          <h1 className="mt-1 text-[32px] font-semibold leading-tight tracking-tight text-[#20272b]">
            Admin Accounts
          </h1>
          <p className="mt-1 text-[15px] text-[#879095]">
            Create and manage administrator accounts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/admin/dashboard"
            className="rounded-xl border border-[#dcebd8] bg-white px-5 py-3 text-[14px] font-medium text-[#527b59] transition hover:bg-[#f4faf2]"
          >
            ← Dashboard
          </Link>
          <button
            type="button"
            onClick={() => void loadAccounts()}
            disabled={loading}
            className="rounded-xl bg-[#b9dcae] px-5 py-3 text-[14px] font-semibold text-[#243b29] transition hover:bg-[#a9d29c] disabled:opacity-50"
          >
            {loading ? "Refreshing..." : "Refresh Accounts"}
          </button>
        </div>
      </header>

      <div className="mx-auto w-full max-w-[1600px] px-5 py-8 sm:px-8 lg:px-10 lg:py-10">
        <div className="mb-8">
          <p className="text-[14px] font-medium text-[#527b59]">
            Store administration
          </p>
          <h2 className="mt-2 text-[36px] font-semibold leading-tight tracking-tight text-[#20272b]">
            Manage administrator access
          </h2>
          <p className="mt-2 text-[15px] text-[#879095]">
            Create new administrator accounts and control existing account access.
          </p>
        </div>

        {error && (
          <p
            role="alert"
            className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-[14px] text-red-800"
          >
            {error}
          </p>
        )}

        {message && (
          <p
            role="status"
            className="mb-5 rounded-xl border border-[#d3e8ce] bg-[#f0f8ee] p-4 text-[14px] text-[#426b49]"
          >
            {message}
          </p>
        )}

        <section className="mb-7 grid gap-5 sm:grid-cols-3">
          {[
            { title: "Total Accounts", value: accounts.length, note: "Registered administrators" },
            {
              title: "Active Accounts",
              value: accounts.filter((account) => account.is_active).length,
              note: "Accounts with access enabled",
            },
            {
              title: "Disabled Accounts",
              value: accounts.filter((account) => !account.is_active).length,
              note: "Accounts with access disabled",
            },
          ].map((stat) => (
            <article
              key={stat.title}
              className="rounded-2xl border border-[#e0e4e5] bg-white p-6 shadow-[0_1px_3px_rgba(20,35,30,0.025)]"
            >
              <p className="text-[15px] text-[#899196]">{stat.title}</p>
              <p className="mt-3 text-[34px] font-semibold leading-none tracking-tight text-[#20272b]">
                {stat.value}
              </p>
              <p className="mt-4 text-[13px] text-[#9aa1a4]">{stat.note}</p>
            </article>
          ))}
        </section>

        <section className="mb-7 rounded-2xl border border-[#e0e4e5] bg-white p-5 shadow-[0_1px_3px_rgba(20,35,30,0.025)] sm:p-8">
          <div className="mb-6">
            <p className="text-[12px] font-semibold uppercase tracking-[0.18em] text-[#64836a]">
              New administrator
            </p>
            <h2 className="mt-2 text-[24px] font-semibold text-[#20272b]">
              Create Admin Account
            </h2>
            <p className="mt-2 text-[14px] text-[#879095]">
              Use a unique username with only letters, up to 5 characters, and a strong password of at least 12 characters.
            </p>
          </div>

          <form onSubmit={createAccount} className="grid gap-5 md:grid-cols-2">
            <div>
              <label htmlFor="username" className="mb-2 block text-[14px] font-medium text-[#39454a]">
                Username
              </label>
              <input
                id="username"
                required
                minLength={2}
                maxLength={10}
                pattern="[A-Za-z]{2,10}"
                autoComplete="off"
                value={username}
                onChange={(event) => {
                  const nextValue = event.target.value.replace(/[^a-zA-Z]/g, "").slice(0, 10);
                  setUsername(nextValue);
                }}
                placeholder="e.g. admin"
                className="w-full rounded-xl border border-[#dce2e4] bg-[#fafbfb] px-4 py-3.5 text-[14px] text-[#20272b] outline-none placeholder:text-[#a0a8ab] focus:border-[#a8cba2] focus:bg-white"
              />
            </div>

            <div>
              <label htmlFor="email" className="mb-2 block text-[14px] font-medium text-[#39454a]">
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
                className="w-full rounded-xl border border-[#dce2e4] bg-[#fafbfb] px-4 py-3.5 text-[14px] text-[#20272b] outline-none placeholder:text-[#a0a8ab] focus:border-[#a8cba2] focus:bg-white"
              />
            </div>

            <div className="md:col-span-2">
              <label htmlFor="password" className="mb-2 block text-[14px] font-medium text-[#39454a]">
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
                className="w-full rounded-xl border border-[#dce2e4] bg-[#fafbfb] px-4 py-3.5 text-[14px] text-[#20272b] outline-none placeholder:text-[#a0a8ab] focus:border-[#a8cba2] focus:bg-white"
              />
            </div>

            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={creating}
                className="rounded-xl bg-[#b9dcae] px-7 py-3.5 text-[14px] font-semibold text-[#243b29] transition hover:bg-[#a9d29c] disabled:opacity-50"
              >
                {creating ? "Creating Account..." : "Create Admin Account"}
              </button>
            </div>
          </form>
        </section>

        <section className="rounded-2xl border border-[#e0e4e5] bg-white p-5 shadow-[0_1px_3px_rgba(20,35,30,0.025)] sm:p-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[#64836a]">
                Access management
              </p>
              <h2 className="mt-2 text-[24px] font-semibold text-[#20272b]">
                Registered Administrators
              </h2>
              <p className="mt-2 text-[14px] text-[#879095]">
                {filteredAccounts.length} account(s) shown
              </p>
            </div>

            <input
              type="search"
              aria-label="Search admin accounts"
              placeholder="Search username or email"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="w-full rounded-xl border border-[#dce2e4] bg-[#fafbfb] px-4 py-3.5 text-[14px] text-[#20272b] outline-none placeholder:text-[#a0a8ab] focus:border-[#a8cba2] sm:max-w-sm"
            />
          </div>

          {loading ? (
            <p className="py-12 text-center text-[14px] text-[#879095]">
              Loading accounts...
            </p>
          ) : filteredAccounts.length === 0 ? (
            <p className="py-12 text-center text-[14px] text-[#879095]">
              No admin accounts found.
            </p>
          ) : (
            <div className="mt-6 overflow-x-auto">
              <table className="w-full min-w-[650px] text-left text-[14px]">
                <thead>
                  <tr className="border-b border-[#e8ecec] text-[12px] uppercase tracking-wider text-[#899196]">
                    <th className="px-4 py-4 font-semibold">Administrator</th>
                    <th className="px-4 py-4 font-semibold">Created</th>
                    <th className="px-4 py-4 font-semibold">Status</th>
                    <th className="px-4 py-4 font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAccounts.map((account) => (
                    <tr key={account.id} className="border-b border-[#edf0f0] last:border-0">
                      <td className="px-4 py-5">
                        <p className="font-semibold text-[#283238]">
                          {account.username}
                        </p>
                        <p className="mt-1 text-[13px] text-[#879095]">
                          {account.email}
                        </p>
                      </td>
                      <td className="px-4 py-5 text-[#657177]">
                        {new Date(account.created_at).toLocaleDateString("en-IN")}
                      </td>
                      <td className="px-4 py-5">
                        <span
                          className={`rounded-full border px-3 py-1.5 text-[12px] font-medium ${
                            account.is_active
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                              : "border-red-200 bg-red-50 text-red-700"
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
                          className="rounded-xl border border-[#dcebd8] px-4 py-2.5 text-[13px] font-semibold text-[#527b59] transition hover:bg-[#f4faf2] disabled:opacity-50"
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

        <footer className="py-8 text-center text-[12px] tracking-wide text-[#9aa1a4]">
          GO-GREEN · ADMIN ACCOUNT MANAGEMENT
        </footer>
      </div>
    </main>
  );
}
