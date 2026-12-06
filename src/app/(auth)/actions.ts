"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { guestCookie, supabaseReady } from "@/lib/config";
import { serverClient } from "@/lib/supabase";

export type AuthState = { error?: string; success?: string };
const credentials = z.object({ email: z.email().max(254), password: z.string().min(8).max(128) });

async function callbackUrl(next: "/company" | "/reset-password") {
  const request = await headers();
  const requestHost = request.get("x-forwarded-host") ?? request.get("host");
  const proto = request.get("x-forwarded-proto") === "http" ? "http" : "https";
  const url = new URL("/auth/callback", process.env.NEXT_PUBLIC_APP_URL || `${proto}://${requestHost}`);
  url.searchParams.set("next", next);
  return url.href;
}

export async function authenticate(_state: AuthState, fields: FormData): Promise<AuthState> {
  if (!supabaseReady) return { error: "Connect Supabase before using authentication." };
  const mode = fields.get("mode");
  const client = await serverClient();
  const email = String(fields.get("email") ?? "").trim();
  const password = String(fields.get("password") ?? "");
  if (mode === "forgot") {
    if (!z.email().max(254).safeParse(email).success) return { error: "Enter a valid email address." };
    await client.auth.resetPasswordForEmail(email, { redirectTo: await callbackUrl("/reset-password") });
    return { success: "If the address is registered, a recovery email will arrive shortly. Open the link in the browser where you requested it." };
  }
  if (mode === "reset") {
    if (password.length < 8 || password.length > 128) return { error: "Use a password with 8 to 128 characters." };
    const { data } = await client.auth.getClaims();
    if (!data?.claims.sub) return { error: "Request a fresh recovery link and open it in this browser." };
    const { error } = await client.auth.updateUser({ password });
    if (error) return { error: "Your password could not be updated. Request a fresh link or try a different password." };
    (await cookies()).delete(guestCookie);
    redirect("/");
  }
  const input = credentials.safeParse({ email, password });
  if (!input.success) return { error: "Enter a valid email address and a password with 8 to 128 characters." };
  if (mode === "signup") {
    const { data, error } = await client.auth.signUp({ ...input.data, options: { emailRedirectTo: await callbackUrl("/company") } });
    if (error) return { error: error.status === 429 ? "Email limits were reached. Try again later." : "The account could not be created. Check the details and try again." };
    if (data.session) {
      (await cookies()).delete(guestCookie);
      redirect("/company");
    }
    return { success: "Check your email to confirm your account. Open the confirmation link in this browser." };
  }
  if (mode !== "login") return { error: "Choose a valid authentication action." };
  const { data, error } = await client.auth.signInWithPassword(input.data);
  if (error) return { error: error.status === 429 ? "Too many sign-in attempts. Try again later." : "Sign-in failed. Check your email and password and confirm your email address." };
  (await cookies()).delete(guestCookie);
  const company = await client.from("companies").select("id").eq("owner_id", data.user.id).maybeSingle();
  redirect(company.data || company.error ? "/" : "/company");
}

export async function logout() {
  (await cookies()).delete(guestCookie);
  if (supabaseReady) {
    const client = await serverClient();
    await client.auth.signOut({ scope: "local" });
  }
  redirect("/login");
}

export async function exitGuest() {
  (await cookies()).delete(guestCookie);
  redirect("/login");
}
