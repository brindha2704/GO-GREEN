"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Profile = {
  id: string;
  full_name: string | null;
  phone: string | null;
  address: string | null;
  pincode: string | null;
};

type IconName = "user" | "bag" | "edit" | "pin" | "phone" | "logout" | "leaf";

type AccountOrder = {
  id?: string | number;
  orderId?: string | number;
  date?: string;
  orderDate?: string;
  status?: string;
  paymentMethod?: string;
  paymentStatus?: string;
  items?: Array<{
    id?: string | number;
    product_id?: string | number;
    productId?: string | number;
    name?: string;
    productName?: string;
    product_name?: string;
    title?: string;
    image?: string;
    imageUrl?: string;
    image_url?: string;
    product_image?: string;
    quantity?: number | string;
    price?: number | string;
  }>;
  products?: Array<{
    id?: string | number;
    product_id?: string | number;
    productId?: string | number;
    name?: string;
    productName?: string;
    product_name?: string;
    title?: string;
    image?: string;
    imageUrl?: string;
    image_url?: string;
    product_image?: string;
    quantity?: number | string;
    price?: number | string;
  }>;
  total?: number | string;
  totalAmount?: number | string;
};

function getCachedOrders(): AccountOrder[] {
  try {
    const savedOrders: unknown = JSON.parse(
      localStorage.getItem("go-green-orders") || "[]"
    );

    if (!Array.isArray(savedOrders)) return [];

    return savedOrders.filter((value): value is AccountOrder => {
      if (!value || typeof value !== "object" || Array.isArray(value)) {
        return false;
      }

      const order = value as Record<string, unknown>;
      const id = order.orderId ?? order.id;
      const items = order.items ?? order.products ?? [];

      return (
        (typeof id === "string" || typeof id === "number") &&
        Array.isArray(items) &&
        items.every((item) => item && typeof item === "object" && !Array.isArray(item))
      );
    });
  } catch (error) {
    console.error("Could not read locally saved orders:", error);
    return [];
  }
}

const palmBackground =
  "url('/images/hero/Golden%20Coconut%20Palm%20Canopy.png')";

function Icon({ name, size = 21 }: { name: IconName; size?: number }) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.7,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
  };

  switch (name) {
    case "user":
      return (
        <svg {...common}>
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21v-2a8 8 0 0 1 16 0v2" />
        </svg>
      );
    case "bag":
      return (
        <svg {...common}>
          <path d="M5 8h14l1 13H4L5 8Z" />
          <path d="M9 9V6a3 3 0 0 1 6 0v3" />
        </svg>
      );
    case "edit":
      return (
        <svg {...common}>
          <path d="m15 5 4 4M4 20l4-.8L19 8a2.8 2.8 0 0 0-4-4L4 15l0 5Z" />
        </svg>
      );
    case "pin":
      return (
        <svg {...common}>
          <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
          <circle cx="12" cy="10" r="2.5" />
        </svg>
      );
    case "phone":
      return (
        <svg {...common}>
          <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.4 19.4 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.9a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.2-1.3a2 2 0 0 1 2.1-.5c.9.3 1.9.6 2.9.7a2 2 0 0 1 1.8 2.1Z" />
        </svg>
      );
    case "logout":
      return (
        <svg {...common}>
          <path d="M10 17l5-5-5-5M15 12H3" />
          <path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" />
        </svg>
      );
    case "leaf":
      return (
        <svg {...common}>
          <path d="M20 4C11 4 5 7 5 14a6 6 0 0 0 6 6c7 0 9-7 9-16Z" />
          <path d="M3 21c3-6 7-9 13-12" />
        </svg>
      );
  }
}

function InfoCard({
  label,
  value,
  icon,
}: {
  label: string;
  value?: string | null;
  icon?: "user" | "phone" | "pin";
}) {
  return (
    <div className="rounded-xl border border-[#d9b85c]/25 bg-[#061b12]/90 p-5 transition hover:border-[#e8c76b]/70">
      <div className="flex items-center gap-2 text-[#e8c76b]">
        {icon && <Icon name={icon} size={18} />}
        <p className="text-xs font-semibold uppercase tracking-[0.15em]">
          {label}
        </p>
      </div>
      <p className="mt-3 break-words text-sm font-medium text-white">
        {value?.trim() || "Not provided"}
      </p>
    </div>
  );
}

function MenuLink({
  href,
  icon,
  title,
  description,
}: {
  href: string;
  icon: "user" | "bag" | "edit" | "pin";
  title: string;
  description: string;
}) {
  return (
    <Link
      href={href}
      className="group flex items-center gap-4 rounded-xl border border-[#d9b85c]/20 bg-[#061b12]/90 p-4 transition hover:border-[#e8c76b]/70 hover:bg-[#0c2b1c]"
    >
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#d9b85c]/40 bg-[#d9b85c]/10 text-[#e8c76b]">
        <Icon name={icon} size={21} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-white group-hover:text-[#f0cf77]">
          {title}
        </span>
        <span className="mt-1 block text-xs text-gray-400">
          {description}
        </span>
      </span>
      <span className="text-lg text-[#e8c76b]">→</span>
    </Link>
  );
}

export default function AccountPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);
  const [orders, setOrders] = useState<AccountOrder[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [ordersError, setOrdersError] = useState("");
  const [cancelingOrder, setCancelingOrder] = useState<string | null>(null);
  const [showOrderHistory, setShowOrderHistory] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadOrderHistory() {
      try {
        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser();

        if (userError) throw userError;
        if (!user) {
          if (active) setOrders([]);
          return;
        }

        const { data: orderRows, error: orderError } = await supabase
          .from("orders")
          .select("*")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false });

        if (orderError) throw orderError;

        const dbOrders = orderRows ?? [];
        if (dbOrders.length === 0) {
          if (active) setOrders(getCachedOrders());
          return;
        }

        const orderIds = dbOrders.map((order) => String(order.id));
        const { data: itemRows, error: itemError } = await supabase
          .from("order_items")
          .select("*")
          .in("order_id", orderIds);

        if (itemError) throw itemError;

        const items = itemRows ?? [];
        const productIds = [
          ...new Set(
            items
              .map((item) => item.product_id)
              .filter((id) => id !== null && id !== undefined)
              .map(String)
          ),
        ];
        let productRows: Record<string, unknown>[] = [];

        if (productIds.length > 0) {
          const { data, error: productError } = await supabase
            .from("products")
            .select("*")
            .in("id", productIds);

          if (productError) {
            console.warn("Could not load order product images:", productError.message);
          } else {
            productRows = (data ?? []) as Record<string, unknown>[];
          }
        }

        const { data: paymentRows, error: paymentError } = await supabase
          .from("order_payments")
          .select("order_id, payment_method, payment_status")
          .in("order_id", orderIds);

        if (paymentError) {
          console.warn("Could not load order payment details:", paymentError.message);
        }

        const history: AccountOrder[] = dbOrders.map((order) => {
          const orderItems = items
            .filter((item) => String(item.order_id) === String(order.id))
            .map((item) => {
              const product = productRows.find(
                (row) => String(row.id) === String(item.product_id)
              );
              const image =
                product?.image_url ??
                product?.image ??
                product?.imageUrl ??
                product?.product_image;

              return {
                id: item.id,
                product_id: item.product_id,
                product_name: item.product_name ?? product?.name ?? "Product",
                name: item.product_name ?? product?.name ?? "Product",
                image: typeof image === "string" ? image : undefined,
                quantity: item.quantity,
                price: item.unit_price ?? item.price,
              };
            });
          const payment = (paymentRows ?? []).find(
            (row) => String(row.order_id) === String(order.id)
          );

          return {
            id: order.id,
            orderId: order.id,
            date: order.created_at,
            orderDate: order.created_at,
            status: order.order_status ?? order.status ?? "pending",
            paymentMethod:
              payment?.payment_method ??
              order.payment_method ??
              "Payment method unavailable",
            paymentStatus:
              payment?.payment_status ??
              order.payment_status ??
              "Payment status unavailable",
            items: orderItems,
            total: order.total_amount ?? 0,
            totalAmount: order.total_amount ?? 0,
          };
        });

        if (active) {
          setOrders(history);
          setOrdersError("");
        }
      } catch (loadError) {
        console.error("Could not load account order history:", loadError);
        if (active) {
          setOrdersError(
            loadError instanceof Error
              ? loadError.message
              : "Unable to load order history. Please try again."
          );
        }
      } finally {
        if (active) setOrdersLoading(false);
      }
    }

    void loadOrderHistory();

    return () => {
      active = false;
    };
  }, []);

  async function cancelOrder(order: AccountOrder, index: number) {
    const orderId = String(order.orderId ?? order.id ?? `ORDER-${index + 1}`);
    const status = (order.status ?? "").toLowerCase();

    if (!["pending", "confirmed", "order placed", "placed"].includes(status)) {
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to cancel order #${orderId}?`
    );
    if (!confirmed) return;

    setCancelingOrder(orderId);
    setError("");

    try {
      // Use the server API so cancellation can be checked securely against Supabase.
      const { data: { session }, error: sessionError } =
        await supabase.auth.getSession();

      if (sessionError) throw sessionError;
      if (!session) {
        router.replace("/login?next=/account");
        return;
      }

      const response = await fetch("/api/orders/cancel", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ orderId }),
      });

      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(
          typeof result.message === "string"
            ? result.message
            : "Unable to cancel this order. Please try again."
        );
      }

      if (!result.order) {
        throw new Error("The server did not confirm the order cancellation.");
      }

      // Update the local preview only after Supabase confirms the change.
      const updatedOrders = orders.map((existing, orderIndex) => {
        const existingId = String(
          existing.orderId ?? existing.id ?? `ORDER-${orderIndex + 1}`
        );
        return existingId === orderId
          ? { ...existing, status: "cancelled" }
          : existing;
      });

      setOrders(updatedOrders);
      localStorage.setItem("go-green-orders", JSON.stringify(updatedOrders));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to cancel this order. Please try again."
      );
    } finally {
      setCancelingOrder(null);
    }
  }

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      try {
        const { data, error: sessionError } =
          await supabase.auth.getSession();
        if (sessionError) throw sessionError;

        const session = data.session;
        if (!session) {
          router.replace("/login?next=/account");
          return;
        }

        // Read the signed-in customer's profile from the profiles table.
        const { data: existingProfile, error: profileError } = await supabase
          .from("profiles")
          .select("id, full_name, phone, address, pincode")
          .eq("id", session.user.id)
          .maybeSingle();

        if (profileError) throw profileError;

        let customer = existingProfile as Profile | null;

        // Create the profile row if registration did not create one.
        if (!customer) {
          const metadataName =
            typeof session.user.user_metadata?.full_name === "string"
              ? session.user.user_metadata.full_name
              : typeof session.user.user_metadata?.name === "string"
                ? session.user.user_metadata.name
                : "";

          const { data: createdProfile, error: insertError } = await supabase
            .from("profiles")
            .insert({
              id: session.user.id,
              full_name: metadataName,
              phone: null,
              address: null,
              pincode: null,
            })
            .select("id, full_name, phone, address, pincode")
            .single();

          if (insertError) throw insertError;
          customer = createdProfile as Profile;
        }

        if (active) {
          setEmail(session.user.email ?? "");
          setProfile(customer);
        }
      } catch (err) {
        console.error("Account loading error:", err);
        if (active) {
          setError("Could not load your account. Please refresh the page.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadProfile();
    return () => {
      active = false;
    };
  }, [router]);

  async function handleLogout() {
    setLoggingOut(true);
    setError("");
    try {
      localStorage.removeItem("go-green-orders");
      localStorage.removeItem("go-green-cart");
      localStorage.removeItem("go-green-wishlist");
      localStorage.removeItem("go-green-pending-cart-product");
      localStorage.removeItem("go-green-pending-cart-quantity");

      const { error: logoutError } = await supabase.auth.signOut();
      if (logoutError) throw logoutError;
      router.replace("/login");
      router.refresh();
    } catch (err) {
      console.error("Logout error:", err);
      setError("Logout failed. Please try again.");
      setLoggingOut(false);
    }
  }

  const name = profile?.full_name?.trim() || "Customer";
  const initials =
    name === "Customer"
      ? "C"
      : name
          .split(/\s+/)
          .slice(0, 2)
          .map((part) => part[0])
          .join("")
          .toUpperCase();

  if (loading) {
    return (
      <main
        className="flex min-h-screen items-center justify-center bg-cover bg-center"
        style={{ backgroundImage: palmBackground }}
      >
        <div className="rounded-xl border border-[#e8c76b]/40 bg-[#061b12]/95 px-8 py-6 text-white">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-green-900 border-t-[#e8c76b]" />
          <p className="mt-4 text-sm">Loading your account...</p>
        </div>
      </main>
    );
  }

  return (
    <main className="relative min-h-screen overflow-x-clip bg-[#06170f] text-white">
      <div
        aria-hidden="true"
        className="fixed inset-0 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: palmBackground }}
      />
      <div aria-hidden="true" className="fixed inset-0 bg-[#03130c]/80" />

      <div className="relative z-10">
        <div className="bg-[#e6c36b] px-3 py-2 text-center text-[9px] font-medium uppercase tracking-[0.22em] text-[#07170e] sm:text-[10px]">
          Special offers on natural coir products · Eco-friendly living · Shop GoGreen today
        </div>

        <header className="border-b border-white/5 bg-[#04170e]/95 backdrop-blur-md">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
            <Link href="/shop" aria-label="GoGreen home" className="flex shrink-0 items-center gap-2">
              <div className="relative h-10 w-10 overflow-hidden bg-[#0d3924]">
                <Image
                  src="/images/logo.png.jpeg"
                  alt="GoGreen logo"
                  fill
                  sizes="40px"
                  className="object-contain"
                  priority
                />
              </div>
              <span className="text-lg font-bold tracking-tight text-[#e8c76b]">
                GoGreen
              </span>
            </Link>

            <nav className="hidden items-center gap-6 text-xs text-gray-200 md:flex">
              <Link href="/shop" className="transition hover:text-[#e8c76b]">Home</Link>
              <Link href="/shop" className="transition hover:text-[#e8c76b]">About</Link>
              <Link href="/shop" className="transition hover:text-[#e8c76b]">Facilities</Link>
              <Link href="/shop" className="text-[#e8c76b]">Shop</Link>
              <Link href="/shop" className="transition hover:text-[#e8c76b]">Contact</Link>
            </nav>

            <div className="flex items-center gap-2 sm:gap-3">
              <Link
                href="/shop"
                className="hidden rounded-full border border-[#e8c76b]/50 px-4 py-2 text-xs font-medium text-[#e8c76b] transition hover:bg-[#e8c76b] hover:text-[#06170f] sm:inline-flex"
              >
                <Icon name="bag" size={15} />
                <span className="ml-2">Shop</span>
              </Link>
              <Link
                href="/account"
                aria-label="My Account"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-[#e8c76b] text-[#e8c76b] transition hover:bg-[#e8c76b] hover:text-[#06170f]"
              >
                <Icon name="user" size={21} />
              </Link>
            </div>
          </div>
        </header>

        <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
          <div className="mb-7">
            <Link href="/shop" className="text-xs text-[#e8c76b] hover:text-white">
              ← Back to shop
            </Link>
            <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
              My Account
            </h1>
            <p className="mt-2 text-sm text-gray-300">
              Welcome back, {name}. Manage your GoGreen account.
            </p>
          </div>

          {error && (
            <div role="alert" className="mb-5 rounded-lg border border-red-500/40 bg-red-950/90 p-4 text-sm text-red-200">
              {error}
            </div>
          )}

          <div className="grid items-start gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
            <aside className="overflow-hidden rounded-2xl border border-[#e8c76b]/35 bg-[#06170f]/95 shadow-xl shadow-black/20">
              <div className="border-b border-[#e8c76b]/20 bg-gradient-to-br from-[#103b25] to-[#06170f] p-6">
                <div className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#e8c76b] bg-[#06170f] text-xl font-bold text-[#e8c76b]">
                  {initials}
                </div>
                <h2 className="mt-4 break-words text-xl font-bold">{name}</h2>
                <p className="mt-1 break-all text-xs text-gray-300">{email}</p>
                <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-green-500/30 bg-green-950/70 px-3 py-1.5 text-[10px] text-green-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-green-400" />
                  Customer account
                </div>
              </div>

              <div className="space-y-1 p-3">
                <p className="px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-gray-500">
                  Account menu
                </p>
                <button
                  type="button"
                  onClick={() => setShowOrderHistory(false)}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-sm font-medium transition ${
                    !showOrderHistory
                      ? "border border-[#e8c76b]/25 bg-[#e8c76b]/10 text-[#e8c76b]"
                      : "text-gray-300 hover:bg-white/5 hover:text-[#e8c76b]"
                  }`}
                >
                  <Icon name="user" />
                  Profile overview
                </button>
                <button
                  type="button"
                  onClick={() => setShowOrderHistory(true)}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-sm transition ${
                    showOrderHistory
                      ? "border border-[#e8c76b]/25 bg-[#e8c76b]/10 font-medium text-[#e8c76b]"
                      : "text-gray-300 hover:bg-white/5 hover:text-[#e8c76b]"
                  }`}
                >
                  <Icon name="bag" />
                  My Orders
                </button>
                <Link href="/account/edit" className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm text-gray-300 transition hover:bg-white/5 hover:text-[#e8c76b]">
                  <Icon name="edit" />
                  Edit profile
                </Link>
                <Link href="/account/addresses" className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm text-gray-300 transition hover:bg-white/5 hover:text-[#e8c76b]">
                  <Icon name="pin" />
                  My addresses
                </Link>
                <Link href="/account/change-password" className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm text-gray-300 transition hover:bg-white/5 hover:text-[#e8c76b]">
                  <Icon name="user" />
                  Change password
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm text-red-300 transition hover:bg-red-950/60 disabled:opacity-50"
                >
                  <Icon name="logout" />
                  {loggingOut ? "Logging out..." : "Log out"}
                </button>
              </div>
            </aside>

            <div className="min-w-0 space-y-6">
              {!showOrderHistory && (
              <section className="overflow-hidden rounded-2xl border border-[#e8c76b]/35 bg-[#06170f]/95 shadow-xl shadow-black/20">
                <div className="flex items-center justify-between gap-4 border-b border-[#e8c76b]/20 px-5 py-5 sm:px-7">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#e8c76b]">
                      Account details
                    </p>
                    <h2 className="mt-1 text-lg font-bold">Personal Information</h2>
                  </div>
                  <span className="text-[#e8c76b]"><Icon name="user" size={24} /></span>
                </div>

                <div className="grid gap-x-8 px-5 sm:grid-cols-2 sm:px-7">
                  <InfoCard label="Full name" value={profile?.full_name} icon="user" />
                  <InfoCard label="Email address" value={email} />
                  <InfoCard label="Phone number" value={profile?.phone} icon="phone" />
                  <InfoCard label="PIN code" value={profile?.pincode} icon="pin" />
                  <div className="sm:col-span-2">
                    <InfoCard label="Delivery address" value={profile?.address} icon="pin" />
                  </div>
                </div>

                <div className="border-t border-[#e8c76b]/20 px-5 py-5 sm:px-7">
                  <Link href="/account/edit" className="inline-flex items-center justify-center gap-2 rounded-full bg-[#e8c76b] px-6 py-3 text-xs font-bold text-[#06170f] transition hover:bg-[#f2d98c]">
                    <Icon name="edit" size={16} />
                    Edit Information
                  </Link>
                </div>
              </section>
              )}

              {showOrderHistory && (
              <section id="order-history" className="overflow-hidden rounded-2xl border border-[#e8c76b]/35 bg-[#06170f]/95 shadow-xl shadow-black/20">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e8c76b]/20 px-5 py-5 sm:px-7">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#e8c76b]">Order history</p>
                    <h2 className="mt-1 text-lg font-bold">My Orders</h2>
                    <p className="mt-1 text-xs text-gray-400">Review your purchases and cancel eligible orders.</p>
                  </div>
                  <Link href="/orders" className="rounded-full border border-[#e8c76b]/50 px-4 py-2 text-xs font-semibold text-[#e8c76b] transition hover:bg-[#e8c76b] hover:text-[#06170f]">
                    View all orders
                  </Link>
                </div>

                <div className="space-y-3 p-4 sm:p-6">
                  {ordersLoading ? (
                    <p className="rounded-xl border border-white/10 bg-black/10 p-5 text-sm text-gray-300">
                      Loading your order history...
                    </p>
                  ) : ordersError ? (
                    <div role="alert" className="rounded-xl border border-red-500/30 bg-red-950/30 p-5">
                      <p className="text-sm text-red-200">
                        Unable to load your order history: {ordersError}
                      </p>
                    </div>
                  ) : orders.length === 0 ? (
                    <div className="rounded-xl border border-white/10 bg-black/10 p-5">
                      <p className="text-sm text-gray-300">No orders found for your account yet.</p>
                      <Link href="/shop" className="mt-3 inline-flex text-sm font-semibold text-[#e8c76b] hover:underline">Explore products →</Link>
                    </div>
                  ) : (
                    orders.map((order, index) => {
                      const orderId = order.orderId ?? order.id ?? `ORDER-${index + 1}`;
                      const status = order.status || "Order Placed";
                      const canCancel = ["pending", "confirmed", "order placed", "placed"].includes(status.toLowerCase());
                      const items = order.items ?? order.products ?? [];
                      const total = order.total ?? order.totalAmount ?? items.reduce((sum, item) => sum + Number(item.price ?? 0) * Number(item.quantity ?? 1), 0);
                      const fallbackImages: Record<string, string> = {
                        "traditional coir mat": "/images/products/image(20261020-061005).png",
                        "round coir mat": "/images/products/image(20261020-061211).png",
                        "round shape mat": "/images/products/image(20261020-061211).png",
                        "natural coir bowl liners": "/images/products/Five Natural Coir Bowl Liners.png",
                        "coir roll matting": "/images/products/Rolled Natural Coir Fiber Mat.png",
                        "home sweet home doormat": "/images/products/Home Sweet Home Coir Doormat.png",
                        "natural coir plant pot": "/images/products/Natural Coir Fiber Plant Pot.png",
                        "garden coir pot": "/images/products/Natural Coir Fiber Plant Pot.png",
                        "cottage garden doormat": "/images/products/House-Shaped Cottage Garden Doormat.png",
                        "watermelon shape mat": "/images/products/Watermelon Slice Coir Doormat.png",
                        "elephant coir doormat": "/images/products/Elephant Coir Doormat with Ornate Saddle.png",
                        "cheerful puppy doormat": "/images/products/Cheerful Puppy Coir Doormat.png",
                        "cheerful cat doormat": "/images/products/Cheerful Cat Paw Coir Doormat.png",
                        "printed mate": "/images/products/image(20261020-061005).png",
                        "printed mat": "/images/products/image(20261020-061005).png",
                      };
                      const resolvedItems = items.map((item) => {
                        const itemName = item.name ?? item.productName ?? item.product_name ?? item.title ?? "Product";
                        const itemImage = item.image ?? item.imageUrl ?? item.image_url ?? item.product_image ?? fallbackImages[itemName.trim().toLowerCase()];
                        return { ...item, itemName, itemImage };
                      });

                      return (
                        <article key={String(orderId)} className="rounded-xl border border-[#e8c76b]/20 bg-[#0a2418] p-4">
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="text-[10px] uppercase tracking-[0.2em] text-gray-400">Order ID</p>
                              <p className="mt-1 break-all font-semibold text-[#f0cf77]">#{orderId}</p>
                              <p className="mt-1 text-xs text-gray-400">{order.orderDate ?? order.date ?? "Date not available"}</p>
                            </div>
                            <span className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase ${status.toLowerCase() === "cancelled" ? "bg-red-950 text-red-300" : status.toLowerCase() === "delivered" ? "bg-green-950 text-green-300" : "bg-[#e8c76b]/15 text-[#e8c76b]"}`}>
                              {status}
                            </span>
                          </div>
                          <div className="mt-4 space-y-3">
                            {resolvedItems.length ? resolvedItems.map((item, itemIndex) => (
                              <div key={String(item.id ?? item.productId ?? item.product_id ?? `${item.itemName}-${itemIndex}`)} className="flex items-center gap-3 rounded-lg border border-white/10 bg-black/10 p-3">
                                {item.itemImage ? (
                                  <img src={item.itemImage} alt={item.itemName} className="h-16 w-16 shrink-0 rounded-lg bg-white object-contain p-1" onError={(event) => { event.currentTarget.style.visibility = "hidden"; }} />
                                ) : (
                                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-[#173326] text-[10px] text-gray-400">No image</div>
                                )}
                                <div className="min-w-0 flex-1">
                                  <p className="break-words text-sm font-medium text-gray-100">{item.itemName}</p>
                                  <p className="mt-1 text-xs text-gray-400">Quantity: {Math.max(1, Number(item.quantity ?? 1))}</p>
                                  {item.price !== undefined && <p className="mt-1 text-xs text-[#e8c76b]">₹{Number(item.price).toLocaleString("en-IN")} each</p>}
                                </div>
                              </div>
                            )) : <p className="text-sm text-gray-300">Product details unavailable</p>}
                          </div>
                          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3">
                            <div>
                              <p className="text-[10px] uppercase tracking-[0.15em] text-gray-400">Total amount</p>
                              <p className="mt-1 font-bold text-white">₹{Number(total || 0).toLocaleString("en-IN")}</p>
                              <p className="mt-1 text-xs text-gray-400">{order.paymentMethod ?? "Payment method not available"}</p>
                            </div>
                            {canCancel && (
                              <button
                                type="button"
                                disabled={cancelingOrder === String(orderId)}
                                onClick={() => cancelOrder(order, index)}
                                className="rounded-full border border-red-400/50 px-4 py-2 text-xs font-semibold text-red-300 transition hover:bg-red-950/70 disabled:opacity-50"
                              >
                                {cancelingOrder === String(orderId) ? "Cancelling..." : "Cancel Order"}
                              </button>
                            )}
                          </div>
                        </article>
                      );
                    })
                  )}
                </div>
              </section>
              )}

              <section>
                <div className="mb-4">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#e8c76b]">Quick access</p>
                  <h2 className="mt-1 text-xl font-bold">Manage Your Account</h2>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <MenuLink href="/account/edit" icon="edit" title="Edit Profile" description="Update your customer information." />
                  <MenuLink href="/account/addresses" icon="pin" title="Delivery Addresses" description="Manage your delivery details." />
                  <MenuLink href="/account/change-password" icon="user" title="Password & Security" description="Manage your account password." />
                  <MenuLink href="/shop" icon="bag" title="Continue Shopping" description="Explore natural coir products." />
                </div>
              </section>
            </div>
          </div>

          <footer className="mt-10 border-t border-[#e8c76b]/20 py-6 text-center text-xs text-gray-400">
            <span className="font-semibold tracking-wider text-[#e8c76b]">GoGreen</span>
            <p className="mt-2">Natural coir products · Eco-friendly living</p>
            <p className="mt-2">© GoGreen. All rights reserved.</p>
          </footer>
        </section>
      </div>
    </main>
  );
}
