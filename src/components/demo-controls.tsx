"use client";

import { useState } from "react";
import { FileCheck2, Sparkles } from "lucide-react";
import type { Evidence } from "@/lib/domain";
import { Source } from "./ui";

export function DemoChat({ examples }: { examples: { question: string; evidence: Evidence }[] }) {
  const [selected, select] = useState<number | null>(null);
  const response = selected === null ? null : examples[selected];

  return <section className="card panel chat-panel">
    <div className="panel-header"><div><h2>Ask this tender</h2><p>Choose a sample question to see the cited passage from the fictional tender.</p></div><Sparkles size={21}/></div>
    <div className="chat-history">
      <div className="chat-start"><div className="question-chips">{examples.map(({ question }, index) =>
        <button type="button" key={question} onClick={() => select(index)} aria-pressed={selected === index}>{question}</button>)}</div></div>
      <div aria-live="polite">{response && <article className="chat-turn">
        <div className="chat-user">{response.question}</div>
        <div className="chat-answer"><span className="chat-answer-label"><Sparkles size={14}/> Tender evidence</span><Source evidence={response.evidence}/></div>
      </article>}</div>
    </div>
  </section>;
}

export function DemoComparison({ children }: { children: React.ReactNode }) {
  const [checked, setChecked] = useState(false);
  return <>
    <div className="comparison-intro"><button className="button button-primary" onClick={() => setChecked(true)} disabled={checked}>
      <FileCheck2 size={16}/>{checked ? "Readiness check complete" : "Run readiness check"}
    </button></div>
    <div role="status" className="visually-hidden">{checked ? "The readiness results are available below." : ""}</div>
    {checked && children}
  </>;
}
