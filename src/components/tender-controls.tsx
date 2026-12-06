"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { FileCheck2, LoaderCircle, Printer, Send, Sparkles } from "lucide-react";
import type { ChatMessage } from "@/lib/domain";
import { post } from "@/lib/api-client";
import { useGuest } from "./guest-context";
import { Notice, Source } from "./ui";

const suggestedQuestions = ["What is the minimum annual turnover required?", "Which documents are mandatory?", "What is the EMD amount?", "What is the submission deadline?"];

export function TenderChat({ tender, messages, enabled }: { tender: string; messages: ChatMessage[]; enabled: boolean }) {
  const router = useRouter();
  const guest = useGuest();
  const [question, setQuestion] = useState("");
  const [asking, setAsking] = useState("");
  const [latest, setLatest] = useState<ChatMessage | null>(null);
  const [error, setError] = useState("");
  const history = latest && !messages.some(message => message.id === latest.id)
    ? [...messages, latest] : messages;

  async function ask(value: string) {
    const text = value.trim();
    if (!text || asking || !enabled) return;
    setAsking(text);
    setError("");
    try {
      const receipt = guest ? await guest.ask(tender, text) : await post<ChatMessage>("chat", { tender, question: text });
      setLatest(receipt);
      setQuestion("");
      if (!guest) router.refresh();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Your question could not be completed.");
      setQuestion(text);
    } finally {
      setAsking("");
    }
  }

  return <section className="card panel chat-panel">
    <div className="panel-header"><div><h2>Ask this tender</h2><p>Answers quote the selected tender and link each passage to its PDF page.</p></div><Sparkles size={21}/></div>
    <div className="chat-history" aria-live="polite">
      {!history.length && <div className="chat-start"><span className="empty-icon"><Sparkles size={23}/></span><h3>What would you like to know?</h3>
        <div className="question-chips">{suggestedQuestions.map(value => <button type="button" key={value} onClick={() => ask(value)} disabled={!enabled || !!asking}>{value}</button>)}</div></div>}
      {history.map(message => <article key={message.id} className="chat-turn"><div className="chat-user">{message.question}</div>
        <div className="chat-answer"><span className="chat-answer-label"><Sparkles size={14}/> Tender evidence</span>
          {message.citations.length ? message.citations.map((citation, index) => <Source key={index} evidence={citation}/>) : <p>{message.answer}</p>}
          {message.retrieval === "full_text" && <small>Used keyword retrieval for this answer.</small>}
        </div></article>)}
      {asking && <div className="chat-turn"><div className="chat-user">{asking}</div><div className="chat-answer"><LoaderCircle className="spinner" size={17}/> Checking tender evidence…</div></div>}
    </div>
    <div className="chat-footer">
      {error && <Notice tone="error">{error}</Notice>}
      {!enabled && <Notice tone="info">Connect Gemini and finish analysis to ask questions.</Notice>}
      <form onSubmit={event => { event.preventDefault(); void ask(question); }} className="chat-input">
        <label className="visually-hidden" htmlFor="question">Ask a question about this tender</label>
        <input id="question" placeholder="Ask about requirements, dates, or submission documents…" value={question} onChange={event => setQuestion(event.target.value)} maxLength={600} disabled={!enabled || !!asking}/>
        <button className="button button-primary" disabled={!enabled || !!asking || !question.trim()}><Send size={16}/> Send</button>
      </form>
    </div>
  </section>;
}

export function CompareButton({ tender, label = "Run readiness check" }: { tender: string; label?: string }) {
  const router = useRouter();
  const guest = useGuest();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  async function run() {
    setPending(true);
    setError("");
    try {
      if (guest) guest.compare(tender);
      else await post("match", { tender });
      if (!guest) router.refresh();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "The comparison could not be completed.");
    } finally {
      setPending(false);
    }
  }
  return <div className="comparison-control"><button className="button button-primary" onClick={run} disabled={pending}>{pending ? <LoaderCircle className="spinner" size={16}/> : <FileCheck2 size={16}/>}
    {pending ? "Comparing…" : label}</button>{error && <Notice tone="error">{error}</Notice>}</div>;
}

export function PrintButton() {
  return <button className="button button-primary" onClick={() => window.print()}><Printer size={16}/> Print / save PDF</button>;
}
