"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check, RotateCcw, X } from "lucide-react";
import type { Fact } from "@/lib/domain";
import { post } from "@/lib/api-client";
import { useGuest } from "./guest-context";
import { Notice } from "./ui";

export function FactControls({ id, verification }: Pick<Fact, "id" | "verification">) {
  const router = useRouter();
  const guest = useGuest();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [state, setState] = useState(verification);
  async function save(next: Fact["verification"]) {
    setBusy(true);
    setError("");
    try {
      if (guest) guest.verify(id, next);
      else await post("verify", { id, state: next });
      setState(next);
      if (!guest) router.refresh();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not save verification.");
    } finally {
      setBusy(false);
    }
  }
  return <div className="fact-controls"><span className={`pill pill-${state === "verified" ? "green" : state === "rejected" ? "red" : "amber"}`}><i/>{state === "verified" ? "Verified" : state === "rejected" ? "Rejected" : "Needs review"}</span>
    <div className="button-row">
      {state !== "verified" && <button className="button button-outline button-small" disabled={busy} onClick={() => save("verified")}><Check size={15}/> Verify fact</button>}
      {state !== "rejected" && <button className="button button-outline button-small" disabled={busy} onClick={() => save("rejected")}><X size={15}/> Reject</button>}
      {state !== "pending" && <button className="button button-outline button-small" disabled={busy} onClick={() => save("pending")}><RotateCcw size={15}/> Reset review</button>}
    </div>{error && <Notice tone="error">{error}</Notice>}</div>;
}
