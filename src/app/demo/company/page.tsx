import { PageTitle, Source } from "@/components/ui";
import { demoCompany, demoDocuments, demoFacts } from "@/lib/demo";

export default function DemoCompany() {
  return <>
    <PageTitle title="Company evidence" description={`Sample records for ${demoCompany}.`}/>
    <section className="card panel">
      <div className="panel-header"><div><h2>Extracted facts</h2><p>Each fact shows the document excerpt and its review status.</p></div></div>
      <div className="requirements-list">{demoFacts.map(fact => <article className="requirement" key={fact.id} id={fact.document_id}>
        <div className="requirement-title"><div><div className="eyebrow">{demoDocuments[fact.document_id]}</div><h3>{fact.label}</h3></div>
          <span className={`pill ${fact.verification === "verified" ? "pill-green" : "pill-amber"}`}><i/>{fact.verification === "verified" ? "Verified" : "Needs review"}</span>
        </div><p>{fact.value}</p><Source evidence={fact.evidence}/>
      </article>)}</div>
    </section>
  </>;
}
