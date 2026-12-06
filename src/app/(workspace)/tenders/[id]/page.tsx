import { TenderView } from "@/components/workspace/tender-detail";
import { tenderTab } from "@/components/tender-tabs";
import { tenderContext, tenderRequirements } from "@/lib/tender";
import type { ChatMessage } from "@/lib/domain";
import { workspace } from "@/lib/workspace";

export default async function TenderPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> }) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const tab = tenderTab(query.tab);
  const aiReady = Boolean(process.env.GEMINI_API_KEY);
  if ((await workspace()).guest) return <TenderView id={id} tab={tab} aiReady={aiReady}/>;
  const context = await tenderContext(id);
  const { client, tender, doc, job, jobError } = context;
  const ready = doc.status === "ready";
  const notes = ready && tab !== "chat" ? await tenderRequirements(context) : null;
  let messages: ChatMessage[] = [];
  let chatError = false;
  if (ready && tab === "chat") {
    const session = await client.from("chat_sessions").select("id").eq("tender_id", id).maybeSingle();
    chatError = Boolean(session.error);
    if (session.data) {
      const history = await client.from("chat_messages").select("id, question, answer, citations, retrieval, created_at")
        .eq("session_id", session.data.id).order("id", { ascending: false }).limit(80);
      messages = ((history.data ?? []) as ChatMessage[]).reverse();
      chatError = Boolean(history.error);
    }
  }
  return <TenderView id={id} tab={tab} aiReady={aiReady} data={{ tender, doc, job, jobError, notes, messages, chatError }}/>;
}
