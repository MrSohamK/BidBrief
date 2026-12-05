import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { supabaseKey, supabaseReady, supabaseUrl } from "./config";

export async function serverClient() {
  if (!supabaseReady) throw new Error("Supabase setup is required.");
  const cookieStore = await cookies();
  return createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: entries => {
        try {
          entries.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Server Components read sessions. The request proxy persists refreshed cookies.
        }
      },
    },
  });
}
