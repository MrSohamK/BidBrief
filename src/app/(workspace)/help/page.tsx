import { BookOpen, Database, ShieldCheck, Sparkles } from "lucide-react";
import { PageTitle } from "@/components/ui";

export default function Help() {
  return <>
    <PageTitle kicker="WORKSPACE" title="Help & setup" description="Connect BidBrief to your services and prepare your first tender."/>
    <div className="help-grid">
      <section className="card form-card"><div className="form-heading"><span className="metric-icon metric-blue"><Database size={19}/></span><div><h2>Connect Supabase</h2><p>Accounts, private PDFs, and workspace data.</p></div></div>
        <ol><li>Create a free project in the <a href="https://supabase.com/dashboard" target="_blank" rel="noreferrer">Supabase dashboard</a>.</li><li>Open <a href="/help/migration" target="_blank" rel="noreferrer">the migration SQL</a>, copy it into <strong>SQL Editor → New query</strong>, and select <strong>Run</strong>.</li><li>Add the project URL and publishable key to your hosting environment.</li><li>Set the site URL and allow the deployed <code>/auth/callback</code> URL.</li></ol>
      </section>
      <section className="card form-card"><div className="form-heading"><span className="metric-icon metric-violet"><Sparkles size={19}/></span><div><h2>Connect Gemini</h2><p>Document extraction, retrieval, and cited answers.</p></div></div>
        <ol><li>Create a Developer API key in <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">Google AI Studio</a>.</li><li>Set <code>GEMINI_API_KEY</code> as a server environment variable in your host.</li><li>Use the project repository’s setup guide to deploy or redeploy the app.</li></ol>
      </section>
      <section className="card form-card"><div className="form-heading"><span className="metric-icon metric-green"><BookOpen size={19}/></span><div><h2>Prepare a bid</h2><p>From the source PDF to a readiness report.</p></div></div>
        <ol><li>Create a company profile and add supporting text-based PDFs.</li><li>Review each extracted fact against its original page.</li><li>Upload a tender, ask questions about it, and run the readiness check.</li><li>Open the report and use your browser’s print dialog to save a PDF.</li></ol>
      </section>
      <section className="card form-card"><div className="form-heading"><span className="metric-icon metric-amber"><ShieldCheck size={19}/></span><div><h2>Development data</h2><p>Use public tenders and fictional company records.</p></div></div>
        <p>Google may use content submitted to unpaid Gemini services to improve its products, depending on regional terms. Keep confidential documents out of this development workspace. Use text-based PDFs up to 10 MB and 120 pages.</p>
      </section>
    </div>
  </>;
}
