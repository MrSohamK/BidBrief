import Link from "next/link";
import { ArrowRight, ClipboardList, FileBadge2 } from "lucide-react";
import { PageTitle, Status } from "@/components/ui";
import { demoCompany, demoTender } from "@/lib/demo";

export default function DemoOverview() {
  return <>
    <PageTitle title="Dashboard" description={`${demoCompany} · Sample workspace`}/>
    <section className="dashboard-hero" aria-labelledby="demo-tender-title">
      <div className="hero-content">
        <h2 id="demo-tender-title">{demoTender.title}</h2>
        <p>Review what the tender asks for, see the cited clauses, and compare them with sample company evidence.</p>
        <div className="hero-actions">
          <Link className="button button-white" href="/demo/tender">Open sample tender <ArrowRight size={16}/></Link>
          <Link className="button button-ghost-light" href="/demo/company"><FileBadge2 size={16}/> Review company evidence</Link>
        </div>
      </div>
    </section>
    <div className="dashboard-grid">
      <section className="card panel">
        <div className="panel-header"><div><h2>Recent tenders</h2><p>Sample tender and analysis status.</p></div><ClipboardList size={19}/></div>
        <div className="table-scroll"><table><thead><tr><th>Tender</th><th>Status</th></tr></thead><tbody><tr>
          <td><Link className="table-title" href="/demo/tender">{demoTender.title}</Link><small>{demoTender.issuer}</small></td>
          <td><Status status="ready"/></td>
        </tr></tbody></table></div>
      </section>
      <section className="card panel">
        <div className="panel-header"><div><h2>Try the sample workflow</h2></div></div>
        <div className="quick-actions">
          <Link href="/demo/tender?tab=chat">Ask tender <ArrowRight size={16}/></Link>
          <Link href="/demo/tender?tab=readiness">Run a readiness check <ArrowRight size={16}/></Link>
        </div>
      </section>
    </div>
  </>;
}
