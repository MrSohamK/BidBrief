import Link from "next/link";
import { AlertCircle, ChevronRight, FileText, type LucideIcon } from "lucide-react";
import { formatDate, type Document, type Evidence, type Result } from "@/lib/domain";

export function Brand({ light = false, href = "/" }: { light?: boolean; href?: string }) {
  return <Link href={href} className={`brand ${light ? "brand-light" : ""}`}><span className="brand-icon"><FileText size={21}/></span><span>BidBrief<span className="brand-period">.</span></span></Link>;
}

export function PageTitle({ kicker, title, description, action }: { kicker?: string; title: string; description?: string; action?: React.ReactNode }) {
  return <div className="page-title"><div>{kicker && <div className="eyebrow">{kicker}</div>}<h1>{title}</h1>{description && <p>{description}</p>}</div>{action}</div>;
}

export function Empty({ icon: Icon = FileText, title, description, action }: { icon?: LucideIcon; title: string; description: string; action?: React.ReactNode }) {
  return <div className="empty"><div className="empty-icon"><Icon size={23}/></div><h3>{title}</h3><p>{description}</p>{action}</div>;
}

export function Notice({ children, tone = "warning" }: { children: React.ReactNode; tone?: "warning" | "error" | "info" }) {
  return <div className={`notice notice-${tone}`} role={tone === "error" ? "alert" : undefined}><AlertCircle size={17}/><div>{children}</div></div>;
}

export const statusLabels: Record<Document["status"], string> = {
  queued: "Awaiting analysis", processing: "Processing", ready: "Analysed", failed: "Needs attention", ocr_required: "OCR needed",
};
const statusTones: Record<Document["status"], string> = {
  queued: "neutral", processing: "blue", ready: "green", failed: "amber", ocr_required: "amber",
};
export function Status({ status }: { status: Document["status"] }) {
  return <span className={`pill pill-${statusTones[status]}`}><i/>{statusLabels[status]}</span>;
}
export const resultTones: Record<Result, string> = {
  MEETS: "green", "DOES NOT MEET": "red", "NEEDS VERIFICATION": "amber", "NOT PROVIDED": "neutral",
};
export function ResultBadge({ result }: { result: Result }) {
  return <span className={`pill pill-${resultTones[result]}`}><i/>{result}</span>;
}
export function Source({ evidence }: { evidence: Evidence }) {
  return <div className="source"><span>PDF page {evidence.page}</span><blockquote>{evidence.quote}</blockquote></div>;
}
export function DateLabel({ value }: { value: string }) {
  return <time dateTime={value}>{formatDate(value)}</time>;
}
export function SectionLink({ href, children }: { href: string; children: React.ReactNode }) {
  return <Link className="text-link" href={href}>{children}<ChevronRight size={15}/></Link>;
}
