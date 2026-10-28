
"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Address = {
  id: string;
  recipient_name: string;
  phone: string;
  address_line: string;
  city: string;
  state: string;
  pincode: string;
  is_default: boolean;
};

type AddressForm = Omit<Address, "id">;

const emptyForm: AddressForm = {
  recipient_name: "",
  phone: "",
  address_line: "",
  city: "",
  state: "",
  pincode: "",
  is_default: false,
};

export default function AddressesPage() {
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [form, setForm] = useState<AddressForm>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const requestHeaders = useCallback(async () => {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    return token ? { Authorization: `Bearer ${token}` } : null;
  }, []);

  const loadAddresses = useCallback(async () => {
    setLoading(true);
    setError("");

    const headers = await requestHeaders();

    if (!headers) {
      setError("Please sign in to manage your addresses.");
      setLoading(false);
      return;
    }

    try {
      const response = await fetch("/api/addresses", { headers });
      const result = await response.json();

      if (!response.ok) throw new Error(result.error || "Unable to load addresses.");
      setAddresses(result.addresses ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load addresses.");
    } finally {
      setLoading(false);
    }
  }, [requestHeaders]);

  useEffect(() => {
    void loadAddresses();
  }, [loadAddresses]);

  function startEdit(address: Address) {
    setEditingId(address.id);
    setForm({
      recipient_name: address.recipient_name,
      phone: address.phone,
      address_line: address.address_line,
      city: address.city,
      state: address.state,
      pincode: address.pincode,
      is_default: address.is_default,
    });
    setMessage("");
    setError("");
  }

  function resetForm() {
    setEditingId(null);
    setForm(emptyForm);
  }

  async function saveAddress(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");

    try {
      const headers = await requestHeaders();
      if (!headers) throw new Error("Please sign in first.");

      const response = await fetch(
        editingId ? `/api/addresses/${editingId}` : "/api/addresses",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { ...headers, "Content-Type": "application/json" },
          body: JSON.stringify(form),
        }
      );

      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to save address.");

      setMessage(editingId ? "Address updated successfully." : "Address saved successfully.");
      resetForm();
      await loadAddresses();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to save address.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteAddress(id: string) {
    if (!window.confirm("Delete this saved address?")) return;

    setError("");
    setMessage("");

    const headers = await requestHeaders();
    if (!headers) {
      setError("Please sign in first.");
      return;
    }

    const response = await fetch(`/api/addresses/${id}`, {
      method: "DELETE",
      headers,
    });

    const result = await response.json();

    if (!response.ok) {
      setError(result.error || "Unable to delete address.");
      return;
    }

    setMessage("Address deleted.");
    await loadAddresses();
  }

  return (
    <main className="min-h-screen bg-[#061810] px-4 py-12 text-[#f4f0e5] sm:px-8">
      <div className="mx-auto max-w-5xl">
        <Link href="/account" className="text-sm text-[#dfbd6b] hover:underline">
          ← My Account
        </Link>

        <p className="mt-6 text-xs uppercase tracking-[0.25em] text-[#dfbd6b]">
          Delivery details
        </p>
        <h1 className="mt-2 text-3xl font-bold">My Addresses</h1>
        <p className="mt-3 text-sm text-white/70">
          Save addresses for faster checkout next time.
        </p>

        {message && (
          <p role="status" className="mt-5 rounded-xl border border-emerald-700 bg-emerald-950/50 p-4 text-emerald-200">
            {message}
          </p>
        )}
        {error && (
          <p role="alert" className="mt-5 rounded-xl border border-red-800 bg-red-950/40 p-4 text-red-200">
            {error}
          </p>
        )}

        <div className="mt-8 grid gap-7 lg:grid-cols-[1fr_1.2fr]">
          <form
            onSubmit={saveAddress}
            className="h-fit space-y-4 rounded-2xl border border-[#dfbd6b]/30 bg-[#0b2419] p-5 sm:p-7"
          >
            <h2 className="text-xl font-semibold text-[#dfbd6b]">
              {editingId ? "Edit Address" : "Add New Address"}
            </h2>

            {([
              ["recipient_name", "Full Name", "Enter recipient name"],
              ["phone", "Phone Number", "10-digit mobile number"],
              ["address_line", "Full Address", "House number, street, area"],
              ["city", "City", "Enter city"],
              ["state", "State", "Enter state"],
              ["pincode", "PIN Code", "6-digit PIN code"],
            ] as const).map(([key, label, placeholder]) => (
              <label key={key} className="block text-sm">
                <span className="mb-2 block text-white/85">{label}</span>
                <input
                  required
                  value={form[key]}
                  maxLength={key === "pincode" ? 6 : undefined}
                  inputMode={key === "phone" || key === "pincode" ? "numeric" : undefined}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, [key]: event.target.value }))
                  }
                  placeholder={placeholder}
                  className="w-full rounded-xl border border-white/20 bg-[#061810] px-4 py-3 outline-none focus:border-[#dfbd6b]"
                />
              </label>
            ))}

            <label className="flex items-center gap-3 text-sm">
              <input
                type="checkbox"
                checked={form.is_default}
                onChange={(event) =>
                  setForm((current) => ({ ...current, is_default: event.target.checked }))
                }
                className="accent-[#dfbd6b]"
              />
              Set as default delivery address
            </label>

            <button
              disabled={saving}
              className="w-full rounded-full bg-[#dfbd6b] px-5 py-3 font-semibold text-[#061810] disabled:opacity-60"
            >
              {saving ? "Saving..." : editingId ? "Update Address" : "Save Address"}
            </button>

            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="w-full rounded-full border border-white/20 px-5 py-3"
              >
                Cancel Edit
              </button>
            )}
          </form>

          <section className="space-y-4">
            <h2 className="text-xl font-semibold">Saved Addresses</h2>

            {loading ? (
              <p className="text-white/70">Loading addresses...</p>
            ) : addresses.length === 0 ? (
              <div className="rounded-2xl border border-white/10 bg-[#0b2419] p-6 text-white/70">
                No saved addresses yet. Add your first address using the form.
              </div>
            ) : (
              addresses.map((address) => (
                <article
                  key={address.id}
                  className="rounded-2xl border border-white/10 bg-[#0b2419] p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <h3 className="font-semibold">{address.recipient_name}</h3>
                    {address.is_default && (
                      <span className="rounded-full bg-[#dfbd6b]/15 px-3 py-1 text-xs text-[#dfbd6b]">
                        Default
                      </span>
                    )}
                  </div>
                  <p className="mt-3 text-sm leading-6 text-white/75">
                    {address.address_line}, {address.city}, {address.state} - {address.pincode}
                  </p>
                  <p className="mt-2 text-sm text-white/75">{address.phone}</p>

                  <div className="mt-5 flex gap-3">
                    <button
                      type="button"
                      onClick={() => startEdit(address)}
                      className="rounded-full border border-[#dfbd6b]/50 px-4 py-2 text-sm text-[#dfbd6b]"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteAddress(address.id)}
                      className="rounded-full border border-red-700/60 px-4 py-2 text-sm text-red-200"
                    >
                      Delete
                    </button>
                  </div>
                </article>
              ))
            )}

            <Link
              href="/payment"
              className="inline-flex rounded-full bg-[#dfbd6b] px-6 py-3 font-semibold text-[#061810]"
            >
              Continue to Checkout →
            </Link>
          </section>
        </div>
      </div>
    </main>
  );
}
