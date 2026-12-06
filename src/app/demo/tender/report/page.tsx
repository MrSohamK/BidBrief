import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { RequirementRows, ResultSummary } from "@/components/readiness";
import { PrintButton } from "@/components/tender-controls";
import { PageTitle } from "@/components/ui";
import { demoCompany, demoMatches, demoRequirements, demoTender } from "@/lib/demo";

export default function DemoReport() {
  return <article className="report">
    <div className="no-print"><Link className="text-link back-link" href="/demo/tender?tab=readiness"><ArrowLeft size={16}/> Bid readiness</Link></div>
    <PageTitle kicker="SAMPLE BID-READINESS REPORT" title={demoTender.title} description={`Prepared for the fictional company ${demoCompany}.`} action={<div className="no-print"><PrintButton/></div>}/>
    <section className="card panel">
      <div className="panel-header"><div><h2>Eligibility summary</h2><p>{demoTender.reference} · {demoRequirements.length} requirements assessed</p></div></div>
      <ResultSummary matches={demoMatches}/>
      <RequirementRows requirements={demoRequirements} matches={demoMatches} report/>
    </section>
  </article>;
}
