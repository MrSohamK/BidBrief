import { AuthScreen } from "@/components/auth";
import { supabaseReady } from "@/lib/config";

export default async function Login({ searchParams }: { searchParams: Promise<{ link?: string }> }) {
  return <AuthScreen mode="login" configured={supabaseReady} expired={(await searchParams).link === "expired"}/>;
}
