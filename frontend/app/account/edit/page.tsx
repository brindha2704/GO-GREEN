
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function EditAccountPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [pincode, setPincode] = useState("");
  const [email, setEmail] = useState("");

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      try {
        const {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession();

        if (sessionError) throw sessionError;

        if (!session) {
          router.replace("/login?next=/account/edit");
          return;
        }

        if (active) setEmail(session.user.email ?? "");

        const { data, error: profileError } = await supabase
          .from("profiles")
          .select("full_name, phone, address, pincode")
          .eq("id", session.user.id)
          .maybeSingle();

        if (profileError) throw profileError;

        if (active && data) {
          setFullName(data.full_name ?? "");
          setPhone(data.phone ?? "");
          setAddress(data.address ?? "");
          setPincode(data.pincode ?? "");
        }
      } catch (err) {
        console.error("Load profile error:", err);

        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load your profile."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadProfile();

    return () => {
      active = false;
    };
  }, [router]);

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");

    const cleanName = fullName.trim();
    const cleanPhone = phone.trim();
    const cleanAddress = address.trim();
    const cleanPincode = pincode.trim();

    if (!cleanName || !cleanPhone || !cleanAddress || !cleanPincode) {
      setError("Please fill in all the fields.");
      return;
    }

    if (!/^\d{10}$/.test(cleanPhone.replace(/\D/g, ""))) {
      setError("Please enter a valid 10-digit phone number.");
      return;
    }

    if (!/^\d{6}$/.test(cleanPincode)) {
      setError("Please enter a valid 6-digit pincode.");
      return;
    }

    setSaving(true);

    try {
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError) throw sessionError;

      if (!session) {
        router.replace("/login?next=/account/edit");
        return;
      }

      const profileValues = {
        id: session.user.id,
        full_name: cleanName,
        phone: cleanPhone,
        address: cleanAddress,
        pincode: cleanPincode,
      };

      // Insert or update the profile using the user's unique ID.
      const { error: saveError } = await supabase
        .from("profiles")
        .upsert(profileValues, { onConflict: "id" });

      if (saveError) throw saveError;

      setMessage("Your profile has been saved successfully.");

      // Refresh account details after saving.
      router.refresh();
    } catch (err) {
      console.error("Save profile error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to save your profile. Please try again."
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#071b12] text-white">
        Loading your details...
      </main>
    );
  }

  return (
    <main
      className="min-h-screen bg-[#071b12] bg-cover bg-center px-4 py-10 text-white"
      style={{
        backgroundImage:
          "linear-gradient(rgba(4, 24, 15, 0.88), rgba(4, 24, 15, 0.94)), url('/images/hero/Golden%20Coconut%20Palm%20Canopy.png')",
      }}
    >
      <div className="mx-auto max-w-2xl">
        <Link
          href="/account"
          className="text-sm text-[#d6bd73] hover:underline"
        >
          ← Back to My Account
        </Link>

        <section className="mt-6 rounded-2xl border border-[#c7ad62]/40 bg-[#10271b]/95 p-6 shadow-2xl sm:p-8">
          <h1 className="text-3xl font-bold text-[#e0c77d]">
            Edit Profile & Address
          </h1>

          <p className="mt-2 text-sm text-gray-300">
            Update your personal details and delivery address.
          </p>

          {error && (
            <p
              role="alert"
              className="mt-5 break-words rounded-lg border border-red-500/40 bg-red-950/40 p-3 text-sm text-red-300"
            >
              {error}
            </p>
          )}

          {message && (
            <p
              role="status"
              className="mt-5 rounded-lg border border-green-500/40 bg-green-950/40 p-3 text-sm text-green-300"
            >
              {message}
            </p>
          )}

          <form onSubmit={handleSave} className="mt-6 space-y-5">
            <div>
              <label htmlFor="fullName" className="mb-2 block text-sm text-gray-200">
                Full Name
              </label>
              <input
                id="fullName"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                autoComplete="name"
                className="w-full rounded-lg border border-[#6e805f] bg-[#071b12] px-4 py-3 outline-none focus:border-[#d6bd73]"
                placeholder="Enter your full name"
              />
            </div>

            <div>
              <label htmlFor="email" className="mb-2 block text-sm text-gray-200">
                Email Address
              </label>
              <input
                id="email"
                type="email"
                value={email}
                readOnly
                className="w-full cursor-not-allowed rounded-lg border border-[#425346] bg-[#182b20] px-4 py-3 text-gray-400"
              />
              <p className="mt-1 text-xs text-gray-400">
                Email cannot be changed on this page.
              </p>
            </div>

            <div>
              <label htmlFor="phone" className="mb-2 block text-sm text-gray-200">
                Phone Number
              </label>
              <input
                id="phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
                autoComplete="tel"
                className="w-full rounded-lg border border-[#6e805f] bg-[#071b12] px-4 py-3 outline-none focus:border-[#d6bd73]"
                placeholder="Enter your 10-digit phone number"
              />
            </div>

            <div>
              <label htmlFor="address" className="mb-2 block text-sm text-gray-200">
                Delivery Address
              </label>
              <textarea
                id="address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                required
                rows={3}
                autoComplete="street-address"
                className="w-full resize-y rounded-lg border border-[#6e805f] bg-[#071b12] px-4 py-3 outline-none focus:border-[#d6bd73]"
                placeholder="Enter your complete address"
              />
            </div>

            <div>
              <label htmlFor="pincode" className="mb-2 block text-sm text-gray-200">
                Pincode
              </label>
              <input
                id="pincode"
                type="text"
                inputMode="numeric"
                autoComplete="postal-code"
                maxLength={6}
                value={pincode}
                onChange={(e) =>
                  setPincode(e.target.value.replace(/\D/g, "").slice(0, 6))
                }
                required
                className="w-full rounded-lg border border-[#6e805f] bg-[#071b12] px-4 py-3 outline-none focus:border-[#d6bd73]"
                placeholder="Enter 6-digit pincode"
              />
            </div>

            <div className="flex flex-col gap-3 pt-2 sm:flex-row">
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-[#d6bd73] px-6 py-3 font-semibold text-[#10271b] transition hover:bg-[#ead79b] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>

              <Link
                href="/account"
                className="rounded-lg border border-[#c7ad62]/60 px-6 py-3 text-center text-[#e0c77d] hover:bg-white/5"
              >
                Cancel
              </Link>
            </div>
          </form>
        </section>
      </div>
    </main>
  );
}
