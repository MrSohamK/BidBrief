import { ReportView } from "@/components/workspace/report";
import { tenderContext, tenderRequirements } from "@/lib/tender";
import { workspace } from "@/lib/workspace";

export default async function Report({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if ((await workspace()).guest) return <ReportView id={id}/>;
  const context = await tenderContext(id);
  const { tender, company, doc } = context;
  const notes = await tenderRequirements(context);
  return <ReportView id={id} data={{ tender, company, doc, ...notes }}/>;
}
