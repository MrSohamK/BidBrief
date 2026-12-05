import { AuthScreen } from "@/components/auth";
import { supabaseReady } from "@/lib/config";
export default function Signup() { return <AuthScreen mode="signup" configured={supabaseReady}/>; }
