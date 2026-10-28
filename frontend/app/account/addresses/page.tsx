
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type AddressDetails = {
  id: string;
  full_name: string | null;
  phone: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  pincode: string | null;
  is_default?: boolean | null;
};

export default function AddressesPage() {
  const router = useRouter();
  const [addresses, setAddresses] = useState<AddressDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAddresses = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const {
        data: { session },
        error: authError,
      } = await supabase.auth.getSession();

      if (authError) {
        throw new Error(`Authentication error: ${authError.message}`);
      }

      if (!session) {
        router.replace("/login");
        return;
      }

      const { data, error: addressError } = await supabase
        .from("addresses")
        .select(
          "id, full_name, phone, address, city, state, pincode, is_default"
        )
        .eq("user_id", session.user.id)
        .order("is_default", { ascending: false });

      if (addressError) {
        console.error("Supabase addresses query error:", addressError);

        throw new Error(
          `Could not load addresses: ${addressError.message} (code: ${
            addressError.code || "unknown"
          })`
        );
      }

      setAddresses((data ?? []) as AddressDetails[]);
    } catch (err: unknown) {
      console.error("Failed to load addresses:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to load your saved addresses."
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadAddresses();
  }, [loadAddresses]);

  return (
    <main
      className="min-h-screen bg-[#071b12] px-4 py-10 text-white"
      style={{
        backgroundImage:
          "linear-gradient(rgba(4,24,15,.88),rgba(4,24,15,.94)),url('/images/hero/Golden%20Coconut%20Palm%20Canopy.png')",
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      <div className="mx-auto max-w-4xl">
        <Link
          href="/account"
          className="text-sm text-[#d6bd73] hover:underline"
        >
          ← My Account
        </Link>

        <div className="mb-8 mt-6">
          <p className="text-xs tracking-[0.3em] text-[#d6bd73]">
            DELIVERY DETAILS
          </p>
          <h1 className="mt-3 text-3xl font-bold text-[#e0c77d]">
            My Addresses
          </h1>
          <p className="mt-2 text-sm text-gray-300">
            Manage your saved delivery addresses.
          </p>
        </div>

        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-xl font-semibold">Saved Addresses</h2>
          <Link
            href="/account/edit"
            className="rounded-lg bg-[#d6bd73] px-5 py-3 font-semibold text-[#10271b] hover:bg-[#ead79b]"
          >
            + Add / Edit Address
          </Link>
        </div>

        {loading ? (
          <p className="rounded-xl bg-[#10271b] p-6">
            Loading your saved addresses...
          </p>
        ) : error ? (
          <div className="rounded-xl border border-red-500/40 bg-red-950/40 p-5">
            <p className="break-words text-red-300">{error}</p>
            <button
              type="button"
              onClick={() => void loadAddresses()}
              className="mt-4 rounded-lg bg-[#d6bd73] px-4 py-2 font-semibold text-[#10271b]"
            >
              Try Again
            </button>
          </div>
        ) : addresses.length === 0 ? (
          <div className="rounded-xl border border-[#6e805f]/60 bg-[#10271b]/95 p-6">
            <p className="text-gray-300">
              No saved addresses found for your account.
            </p>
            <Link
              href="/account/edit"
              className="mt-4 inline-block rounded-lg bg-[#d6bd73] px-5 py-3 font-semibold text-[#10271b]"
            >
              Add New Address
            </Link>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {addresses.map((item) => (
              <article
                key={item.id}
                className="rounded-xl border border-[#c7ad62]/40 bg-[#10271b]/95 p-6"
              >
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-semibold text-[#e0c77d]">
                    {item.full_name || "Delivery Address"}
                  </h3>
                  {item.is_default && (
                    <span className="rounded-full border border-[#c7ad62]/50 px-3 py-1 text-xs text-[#e0c77d]">
                      Default
                    </span>
                  )}
                </div>

                <div className="mt-4 space-y-2 text-sm leading-6 text-gray-200">
                  <p>Phone: {item.phone || "Not provided"}</p>
                  <p>{item.address || "Address not provided"}</p>
                  <p>
                    {[item.city, item.state, item.pincode]
                      .filter(Boolean)
                      .join(", ") || "Location not provided"}
                  </p>
                </div>
              </article>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={() => router.push("/payment")}
          className="mt-8 rounded-full bg-[#d6bd73] px-6 py-3 font-semibold text-[#10271b] hover:bg-[#ead79b]"
        >
          Continue to Checkout →
        </button>
      </div>
    </main>
  );
}
