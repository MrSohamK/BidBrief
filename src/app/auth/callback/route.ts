import { NextResponse, type NextRequest } from "next/server";
import { supabaseReady } from "@/lib/config";
import { serverClient } from "@/lib/supabase";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const token = request.nextUrl.searchParams.get("token_hash");
  const type = request.nextUrl.searchParams.get("type");
  const path = request.nextUrl.searchParams.get("next");
  const next = path === "/reset-password" || path === "/company" ? path : "/";
  const origin = process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin;
  if (supabaseReady) {
    const server = await serverClient();
    if (code) {
      const { error } = await server.auth.exchangeCodeForSession(code);
      if (!error) return NextResponse.redirect(new URL(next, origin));
    } else if (token && (type === "recovery" || type === "email" || type === "signup")) {
      const { error } = await server.auth.verifyOtp({ token_hash: token, type });
      if (!error) return NextResponse.redirect(new URL(type === "recovery" ? "/reset-password" : "/company", origin));
    }
  }
  return NextResponse.redirect(new URL("/login?link=expired", origin));
}
