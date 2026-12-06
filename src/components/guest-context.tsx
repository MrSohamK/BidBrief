"use client";

import { createContext, useContext, useEffect, useState, useSyncExternalStore } from "react";
import { GuestWorkspace } from "@/lib/guest-workspace";

const GuestContext = createContext<GuestWorkspace | null>(null);
const inactive = new GuestWorkspace();

export function GuestProvider({ children }: { children: React.ReactNode }) {
  const [workspace] = useState(() => new GuestWorkspace());
  useEffect(() => {
    const discardRestoredPage = (event: PageTransitionEvent) => {
      if (event.persisted) window.location.reload();
    };
    window.addEventListener("pagehide", workspace.clear);
    window.addEventListener("pageshow", discardRestoredPage);
    return () => {
      window.removeEventListener("pagehide", workspace.clear);
      window.removeEventListener("pageshow", discardRestoredPage);
      workspace.clear();
    };
  }, [workspace]);
  return <GuestContext.Provider value={workspace}>{children}</GuestContext.Provider>;
}

export function useGuest() {
  return useContext(GuestContext);
}

export function useGuestState() {
  const workspace = useGuest() ?? inactive;
  return useSyncExternalStore(workspace.subscribe, workspace.snapshot, workspace.serverSnapshot);
}
