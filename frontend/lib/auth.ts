"use client";

import { supabase } from "@/lib/supabase";

export type CurrentUser = {
  id: string;
  email?: string;
};

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const { data, error } = await supabase.auth.getSession();

  if (error || !data.session?.user) {
    return null;
  }

  return {
    id: data.session.user.id,
    email: data.session.user.email,
  };
}