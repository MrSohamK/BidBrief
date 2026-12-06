"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { UploadForm } from "@/components/document-controls";
import { Notice, PageTitle } from "@/components/ui";
import { useGuest, useGuestState } from "../guest-context";
import type { Company } from "@/lib/domain";

export function UploadTenderView({ configured, company: savedCompany }: { configured: boolean; company: Company | null }) {
  const guest = useGuest();
  const { company: guestCompany } = useGuestState();
  const client = configured || Boolean(guest);
  const company = guest ? guestCompany : savedCompany;
  return <>
    <Link href="/tenders" className="text-link back-link"><ArrowLeft size={16}/> Tenders</Link>
    <PageTitle kicker="TENDERS" title="Upload tender" description="Add a government tender PDF to review its eligibility, fees, and key dates."/>
    {!client && <Notice tone="info">Workspace setup is required. <Link href="/help">Connect Supabase</Link> to upload a tender.</Notice>}
    {client && !company && <Notice tone="info">Create your <Link href="/company">company profile</Link> before uploading a tender.</Notice>}
    <UploadForm kind="tender" enabled={Boolean(client && company)}/>
  </>;
}
