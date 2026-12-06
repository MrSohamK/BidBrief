import { UploadTenderView } from "@/components/workspace/upload-tender";
import { workspace } from "@/lib/workspace";

export default async function UploadTender() {
  const { client, company } = await workspace();
  return <UploadTenderView configured={Boolean(client)} company={company}/>;
}
