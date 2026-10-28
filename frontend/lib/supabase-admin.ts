import "server-only";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

console.log("Supabase URL loaded:", Boolean(supabaseUrl));
console.log("Supabase secret key loaded:", Boolean(serviceRoleKey));

if (!supabaseUrl || !serviceRoleKey) {
  throw new Error(
    "Missing server-side Supabase environment variables. Check frontend/.env.local."
  );
}

export const supabaseAdmin = createClient(
  supabaseUrl,
  serviceRoleKey,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  }
);