"use client";

import { useActionState } from "react";
import Link from "next/link";
import { ArrowRight, Building2, Save } from "lucide-react";
import { saveCompany } from "@/app/(workspace)/company/actions";
import { readCompanyProfile } from "@/lib/company-profile";
import { useGuest } from "./guest-context";
import { profileFields, type Company } from "@/lib/domain";
import { Notice } from "./ui";

export function CompanyForm({ company, enabled }: { company: Company | null; enabled: boolean }) {
  const guest = useGuest();
  const [state, action, pending] = useActionState(guest ? async (_previous, form) => {
    const { data, error } = readCompanyProfile(form);
    if (!data) return { error };
    guest.saveCompany(data.name, data.details);
    return { saved: true };
  } : saveCompany, {});
  return <form action={action} className="card form-card">
    <div className="form-heading"><div className="metric-icon metric-blue"><Building2 size={20}/></div><div><h2>Company information</h2><p>Keep your registrations, experience, and capabilities in one place.</p></div></div>
    {state.error && <Notice tone="error">{state.error}</Notice>}
    {state.saved && <Notice tone="info">Company profile saved. <Link href="/documents?upload=1">Upload supporting documents <ArrowRight size={14}/></Link></Notice>}
    <fieldset disabled={!enabled || pending} className="form-grid">
      <label>Company name <span className="required">*</span><input name="name" placeholder="Registered company name" defaultValue={company?.name} required maxLength={160}/></label>
      {profileFields.map(([key, label, placeholder]) => <label key={key}>{label}
        {["businessType", "industry", "gst", "udyam"].includes(key)
          ? <input name={key} placeholder={placeholder} defaultValue={company?.details[key]} maxLength={2500}/>
          : <textarea name={key} placeholder={placeholder} defaultValue={company?.details[key]} rows={2} maxLength={2500}/>}
      </label>)}
    </fieldset>
    <div className="form-footer"><button className="button button-primary" disabled={!enabled || pending}><Save size={16}/>{pending ? "Saving…" : "Save company profile"}</button></div>
  </form>;
}
