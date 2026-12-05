import { AuthScreen } from "@/components/auth";
import { supabaseReady } from "@/lib/config";
export default function ResetPassword() { return <AuthScreen mode="reset" configured={supabaseReady}/>; }
