import Link from "next/link";
import { ClipboardList, FileText, MessagesSquare } from "lucide-react";

const tabs = [["overview", "Tender overview", FileText], ["chat", "Ask tender", MessagesSquare], ["readiness", "Bid readiness", ClipboardList]] as const;

export function tenderTab(value: string | string[] | undefined) {
  return value === "chat" || value === "readiness" ? value : "overview";
}

export function TenderTabs({ href, tab }: { href: string; tab: ReturnType<typeof tenderTab> }) {
  return <nav className="tabs" aria-label="Tender sections">{tabs.map(([key, label, Icon]) => <Link aria-current={tab === key ? "page" : undefined} key={key}
    href={key === "overview" ? href : `${href}?tab=${key}`} className={tab === key ? "tab-active" : ""}><Icon size={17}/>{label}</Link>)}</nav>;
}
