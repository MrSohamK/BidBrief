import { CompanyView } from "@/components/workspace/company";
import { workspace } from "@/lib/workspace";

export default async function CompanyPage() {
  const { client, company } = await workspace();
  return <CompanyView configured={Boolean(client)} company={company}/>;
}
