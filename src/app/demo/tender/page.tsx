import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { DemoChat, DemoComparison } from "@/components/demo-controls";
import { RequirementRows, ResultSummary } from "@/components/readiness";
import { TenderTabs, tenderTab } from "@/components/tender-tabs";
import { PageTitle, Source, Status } from "@/components/ui";
import { demoMatches, demoQuestions, demoRequirements, demoTender } from "@/lib/demo";

export default async function DemoTender({ searchParams }: { searchParams: Promise<{ tab?: string | string[] }> }) {
  const tab = tenderTab((await searchParams).tab);

  return <>
    <PageTitle title={demoTender.title} description={demoTender.issuer} action={<Status status="ready"/>}/>
    <TenderTabs href="/demo/tender" tab={tab}/>
    {tab === "overview" && <>
      <section className="card panel">
        <div className="panel-header"><div><h2>Tender information</h2></div></div>
        <dl className="metadata-grid">
          <div><dt>Tender reference</dt><dd>{demoTender.reference}</dd></div>
          <div><dt>Issuing organisation</dt><dd>{demoTender.issuer}</dd></div>
          <div><dt>Submission deadline</dt><dd><details><summary>{demoTender.deadline}</summary><Source evidence={demoTender.deadlineEvidence}/></details></dd></div>
        </dl>
      </section>
      <section className="card panel">
        <div className="panel-header"><div><h2>Eligibility and submission requirements</h2><p>Review each clause with its page citation.</p></div></div>
        <RequirementRows requirements={demoRequirements}/>
      </section>
    </>}
    {tab === "chat" && <DemoChat examples={demoQuestions}/>}
    {tab === "readiness" && <section className="card panel">
      <div className="panel-header"><div><h2>Bid-readiness comparison</h2><p>Compare the sample company’s evidence with the tender requirements.</p></div></div>
      <DemoComparison>
        <ResultSummary matches={demoMatches}/>
        <div className="panel-copy"><Link href="/demo/tender/report" className="button button-outline button-small">View report <ArrowRight size={16}/></Link></div>
        <RequirementRows requirements={demoRequirements} matches={demoMatches} documentHref={id => `/demo/company#${id}`}/>
      </DemoComparison>
    </section>}
  </>;
}
