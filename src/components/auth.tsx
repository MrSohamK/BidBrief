"use client";

import { useActionState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { authenticate } from "@/app/(auth)/actions";
import { Brand, Notice } from "./ui";

const modes = {
  login: { title: "Sign in to BidBrief", description: "Open your tender and company workspace.", button: "Sign in" },
  signup: { title: "Create your account", description: "Set up your company’s bid-readiness workspace.", button: "Create account" },
  forgot: { title: "Reset your password", description: "Enter your email to receive a recovery link.", button: "Send recovery link" },
  reset: { title: "Choose a new password", description: "Use a password that you do not share with other sites.", button: "Update password" },
};

export function AuthScreen({ mode, configured, expired = false }: { mode: keyof typeof modes; configured: boolean; expired?: boolean }) {
  const [state, action, pending] = useActionState(authenticate, {});
  const view = modes[mode];
  return <main className="auth-screen"><div className="auth-brand"><Brand/></div>
    <section className="card auth-card"><h1>{view.title}</h1><p>{view.description}</p>
      {!configured && <Notice tone="info">Supabase setup is required. <Link href="/help">View setup guide</Link>.</Notice>}
      {expired && <Notice tone="error">The email link expired or could not be verified. Request a fresh link.</Notice>}
      {state.error && <Notice tone="error">{state.error}</Notice>}
      {state.success && <Notice tone="info">{state.success}</Notice>}
      <form action={action} className="stack-form">
        <input type="hidden" name="mode" value={mode}/>
        {mode !== "reset" && <label>Email address<input type="email" name="email" autoComplete="email" placeholder="name@company.com" required maxLength={254} disabled={!configured}/></label>}
        {mode !== "forgot" && <label>Password<input type="password" name="password" autoComplete={mode === "login" ? "current-password" : "new-password"} minLength={8} maxLength={128} required disabled={!configured}/></label>}
        {mode === "login" && <Link className="text-link" href="/forgot-password">Forgot password?</Link>}
        <button className="button button-primary" disabled={!configured || pending}>{pending ? "Please wait…" : view.button}<ArrowRight size={16}/></button>
      </form>
      <div className="auth-other">{mode === "login" ? <>New to BidBrief? <Link href="/signup">Create an account</Link></>
        : <Link className="text-link" href="/login"><ArrowLeft size={15}/> Back to sign in</Link>}</div>
      {(mode === "login" || mode === "signup") && <div className="auth-guest">
        <Link className="button button-outline" href="/demo" prefetch={false}>Continue as guest <ArrowRight size={16}/></Link>
        <p>Use your own PDFs. Your work clears when you leave or reload the workspace.</p>
      </div>}
    </section>
  </main>;
}
