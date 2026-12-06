import { TendersView } from "@/components/workspace/tenders";
import { workspace, workspaceLists } from "@/lib/workspace";

export default async function Tenders({ searchParams }: { searchParams: Promise<{ q?: string; status?: string }> }) {
  const [{ client }, { tenders, documents, error }, params] = await Promise.all([workspace(), workspaceLists(), searchParams]);
  return <TendersView configured={Boolean(client)} tenders={tenders} documents={documents} error={error} params={params}/>;
}
