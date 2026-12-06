import { OverviewView } from "@/components/workspace/overview";
import { workspace, workspaceLists, workspaceTime } from "@/lib/workspace";

export default async function Overview() {
  const [{ client, company }, { tenders, documents, error }] = await Promise.all([workspace(), workspaceLists()]);
  const docIndex = new Map(documents.map(doc => [doc.id, doc]));
  const ready = tenders.filter(tender => docIndex.get(tender.document_id)?.status === "ready");
  const matched = ready.filter(tender => tender.checked_at && tender.match_revision === company?.evidence_revision);
  let meets = 0;
  let matchLoadError = false;
  if (client && company && matched.length) {
    const results = await Promise.all(matched.map(tender => client.from("requirement_matches").select("requirement_id", { head: true, count: "exact" })
      .eq("tender_id", tender.id).neq("result", "MEETS").then(async failed => {
        if (failed.error) return { eligible: false, error: true };
        if (failed.count) return { eligible: false, error: false };
        const passed = await client.from("requirement_matches").select("requirement_id", { head: true, count: "exact" }).eq("tender_id", tender.id);
        return { eligible: Boolean(passed.count), error: Boolean(passed.error) };
      })));
    meets = results.filter(result => result.eligible).length;
    matchLoadError = results.some(result => result.error);
  }
  return <OverviewView now={workspaceTime()} configured={Boolean(client)} company={company} tenders={tenders} documents={documents}
    error={error} meets={meets} matchLoadError={matchLoadError}/>;
}
