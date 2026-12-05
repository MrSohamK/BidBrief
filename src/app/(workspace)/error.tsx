"use client";

import { RotateCcw } from "lucide-react";
import { Notice, PageTitle } from "@/components/ui";

export default function WorkspaceError({ reset }: { reset: () => void }) {
  return <><PageTitle title="Workspace data unavailable"/><Notice tone="error">BidBrief could not load this page. Check the connection and try again.</Notice><button className="button button-outline" onClick={reset}><RotateCcw size={16}/> Retry</button></>;
}
