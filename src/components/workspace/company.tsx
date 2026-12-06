"use client";

import Link from "next/link";
import { FileBadge2 } from "lucide-react";
import { CompanyForm } from "@/components/company-form";
import { Notice, PageTitle } from "@/components/ui";
import { useGuest, useGuestState } from "../guest-context";
import type { Company } from "@/lib/domain";

export function CompanyView({ configured, company: savedCompany }: { configured: boolean; company: Company | null }) {
  const guest = useGuest();
  const { company: guestCompany } = useGuestState();
  const client = configured || Boolean(guest);
  const company = guest ? guestCompany : savedCompany;
  return <>
    <PageTitle kicker="COMPANY" title="Company profile" description={company ? "Manage the details and qualifications used in your bid workspace." : "Start by entering your company’s name and registration details."}
      action={<Link href="/documents" className="button button-outline"><FileBadge2 size={17}/> Review evidence</Link>}/>
    {!client && <Notice tone="info">Connect Supabase to save your profile. <Link href="/help">View setup guide</Link>.</Notice>}
    <Notice tone="info">Profile fields are self-reported. Review and verify extracted facts in <Link href="/documents">Documents</Link> to include them as verified evidence.</Notice>
    <CompanyForm company={company} enabled={Boolean(client)}/>
  </>;
}
