import { DocumentsView } from "@/components/workspace/documents";
import { workspace, workspaceLists } from "@/lib/workspace";

export default async function Documents({ searchParams }: { searchParams: Promise<{ upload?: string }> }) {
  const [{ client, company }, { documents, error }, query] = await Promise.all([workspace(), workspaceLists(), searchParams]);
  const facts = client && company ? await client.from("company_facts").select("document_id, verification")
    .eq("company_id", company.id).range(0, 999) : null;
  return <DocumentsView configured={Boolean(client)} company={company} documents={documents}
    facts={facts?.data ?? []} error={Boolean(error || facts?.error)} upload={Boolean(query.upload)}/>;
}
