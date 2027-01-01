
"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export default function Navbar() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    let active = true;

    async function checkSession() {
      const { data } = await supabase.auth.getSession();
      if (active) setIsLoggedIn(!!data.session);
    }

    checkSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setIsLoggedIn(!!session);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  return (
    <nav className="flex flex-wrap items-center justify-between gap-4 bg-[#061b12] px-6 py-4 text-[#f5f0df]">
      <Link
        href="/shop"
        aria-label="GoGreen home"
        className="flex items-center gap-2 text-2xl font-bold text-[#e5c36b]"
      >
        <Image
          src="/images/logo.png.jpeg"
          alt=""
          width={42}
          height={42}
          priority
          className="h-10 w-10 rounded-lg object-cover"
        />
        GoGreen
      </Link>

      <div className="flex flex-wrap items-center gap-4 text-sm">
        <Link href="/">Home</Link>
        <Link href="/about">About</Link>
        <Link href="/facilities">Facilities</Link>
        <Link href="/shop">Shop</Link>
        <Link href="/contact">Contact</Link>

        <Link
          href={isLoggedIn ? "/account" : "/login?next=/account"}
          className="rounded-full border border-[#e5c36b] px-4 py-2 text-[#e5c36b] hover:bg-[#e5c36b] hover:text-[#061b12]"
        >
          My Account
        </Link>

        <Link
          href="/cart"
          className="rounded-full bg-[#e5c36b] px-4 py-2 font-semibold text-[#061b12]"
        >
          Cart
        </Link>
      </div>
    </nav>
  );
}
