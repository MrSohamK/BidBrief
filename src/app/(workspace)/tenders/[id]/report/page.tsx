import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { RequirementRows, ResultSummary } from "@/components/readiness";
import { PrintButton } from "@/components/tender-controls";
import { Notice, PageTitle, Source } from "@/components/ui";
import { formatDate, results } from "@/lib/domain";
import { tenderContext, tenderRequirements } from "@/lib/tender";

export default async function Report({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const context = await tenderContext(id);
  const { tender, company, doc } = context;
  const { requirements, matches, current } = await tenderRequirements(context);
  const groups = Object.fromEntries(results.map(result => [result, requirements.filter(requirement =>
    matches.some(match => match.requirement_id === requirement.id && match.result === result))]));
  const headings = ["Requirements met", "Requirements not met", "Items needing verification", "Missing evidence and documents"];
  const risks = requirements.filter(requirement => requirement.category === "disqualification" || requirement.category === "emd" || requirement.category === "fee");
  const readinessLink = `/tenders/${id}?tab=readiness`;

  return <article className="report">
    <div className="no-print"><Link className="text-link back-link" href={readinessLink}><ArrowLeft size={16}/> Bid readiness</Link></div>
    <PageTitle kicker="BID-READINESS REPORT" title={tender.title} description={`Prepared for ${company.name}`} action={current && <div className="no-print"><PrintButton/></div>}/>
    {!current ? <Notice>The readiness report needs a current comparison. <Link href={readinessLink}>Run the readiness check</Link>.</Notice> : <>
      <section className="card form-card report-overview"><h2>Tender overview</h2>
        <dl><div><dt>Issuing organisation</dt><dd>{tender.issuer ?? "Unavailable"}</dd></div><div><dt>Tender reference</dt><dd>{tender.reference_number ?? "Unavailable"}</dd></div>
          <div><dt>Submission deadline</dt><dd>{tender.metadata.deadline?.map(item => item.value).join(" / ") || "Unavailable"}</dd></div>
          <div><dt>Source PDF</dt><dd>{doc.filename}</dd></div><div><dt>Checked</dt><dd>{formatDate(tender.checked_at, true)} IST</dd></div></dl>
        <p>Review this report with the original tender and any amendments. The issuing organisation determines final eligibility. For planning purposes only.</p>
      </section>
      <section className="card panel"><div className="panel-header"><div><h2>Eligibility summary</h2><p>{requirements.length} extracted requirements assessed.</p></div></div>
        <ResultSummary matches={matches}/>
      </section>
      {results.map((result, index) => <section className="card panel" key={result}><div className="panel-header"><div><h2>{headings[index]}</h2></div></div>
        {groups[result].length ? <RequirementRows requirements={groups[result]} matches={matches} report/> : <p className="panel-copy">No items in this section.</p>}</section>)}
      <section className="card form-card"><h2>Important risks</h2>
        {doc.unreadable_pages.length > 0 && <p>Review PDF pages {doc.unreadable_pages.join(", ")} directly. They contain little readable text.</p>}
        {risks.length ? risks.map(risk => <div key={risk.id}><h3>{risk.title}</h3><p>{risk.description}</p><Source evidence={risk.evidence}/></div>) : <p>No payment or disqualification risks were extracted. Read the full tender and any amendments.</p>}
      </section>
      <section className="card form-card"><h2>Recommended next steps</h2>{matches.some(match => match.result !== "MEETS") ? <ol>
        {Array.from(new Set(matches.filter(match => match.result !== "MEETS").map(match => match.next_action))).map(action => <li key={action}>{action}</li>)}
        <li>Review the full tender and amendments before submission.</li>
      </ol> : <p>Review the full tender and amendments before submission. Include the cited company evidence in your bid package.</p>}</section>
    </>}
  </article>;
}
