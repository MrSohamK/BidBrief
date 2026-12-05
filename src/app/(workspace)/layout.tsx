import { workspace } from "@/lib/workspace";
import { Shell } from "@/components/shell";
import { Notice } from "@/components/ui";

export default async function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  const { client, company, email, loadError } = await workspace();
  return <Shell name={company?.name ?? null} email={email} configured={Boolean(client)}>
    {loadError && <Notice tone="error">The company profile could not be loaded. Check your Supabase connection and migration.</Notice>}
    {children}
  </Shell>;
}
