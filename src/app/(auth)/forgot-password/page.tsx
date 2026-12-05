import { AuthScreen } from "@/components/auth";
import { supabaseReady } from "@/lib/config";
export default function ForgotPassword() { return <AuthScreen mode="forgot" configured={supabaseReady}/>; }
