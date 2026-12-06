"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ArrowUpRight, Building2, ChevronDown, CircleHelp, ClipboardList, FolderClosed, LayoutDashboard, LogIn, LogOut, Menu, Plus, X } from "lucide-react";
import { logout } from "@/app/(auth)/actions";
import { Brand } from "./ui";

const nav = [
  { name: "Overview", href: "/", icon: LayoutDashboard },
  { name: "Tenders", href: "/tenders", icon: ClipboardList },
  { name: "Company profile", href: "/company", icon: Building2 },
  { name: "Documents", href: "/documents", icon: FolderClosed },
];

const guestNav = [
  { name: "Overview", href: "/demo", icon: LayoutDashboard },
  { name: "Sample tender", href: "/demo/tender", icon: ClipboardList },
  { name: "Company evidence", href: "/demo/company", icon: Building2 },
];

export function Shell({ children, name, email = "", configured = false, guest = false }: {
  children: React.ReactNode; name: string | null; email?: string; configured?: boolean; guest?: boolean;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const links = guest ? guestNav : nav;
  const home = guest ? "/demo" : "/";
  const active = links.find(item => pathname === item.href || (item.href !== home && pathname.startsWith(`${item.href}/`)));
  const workspace = name ?? "My workspace";
  const initials = name?.split(/\s+/).slice(0, 2).map(word => word[0]).join("").toUpperCase() || "B";

  return <div className="app-shell">
    {open && <button aria-label="Close navigation" onClick={() => setOpen(false)} className="mobile-overlay"/>}
    <aside className={`sidebar ${open ? "sidebar-open" : ""}`}>
      <div className="sidebar-brand"><Brand href={home}/><button className="icon-button mobile-close" onClick={() => setOpen(false)} aria-label="Close navigation"><X size={20}/></button></div>
      <div className="sidebar-body">
        <Link href={guest ? "/demo/company" : "/company"} className="workspace-switch" onClick={() => setOpen(false)}>
          <span className="workspace-avatar">{initials}</span><span className="workspace-switch-label"><strong>{workspace}</strong><small>{guest ? "Sample company" : "Workspace"}</small></span><ChevronDown size={14}/>
        </Link>
        <div className="nav-label">WORKSPACE</div>
        <nav aria-label="Workspace" className="side-nav">{links.map(({ name, href, icon: Icon }) => <Link key={href} href={href} onClick={() => setOpen(false)} aria-current={active?.href === href ? "page" : undefined} className={active?.href === href ? "active" : ""}><Icon size={18}/>{name}</Link>)}</nav>
      </div>
      <div className="sidebar-bottom">
        {guest ? <Link href="/login" className="help-nav"><LogIn size={18}/> Sign in <ArrowUpRight size={14}/></Link>
          : <Link href="/help" onClick={() => setOpen(false)} className={pathname === "/help" ? "help-nav active" : "help-nav"}><CircleHelp size={18}/> Help & setup <ArrowUpRight size={14}/></Link>}
        <div className="account">
          <span className="account-avatar">{guest ? "G" : email ? email[0].toUpperCase() : "B"}</span>
          <div><strong>{guest ? "Guest" : email ? (name ?? "My account") : "BidBrief workspace"}</strong><small>{guest ? "Sample workspace" : email || "Project setup"}</small></div>
          {configured && <form action={logout}><button className="icon-button" title="Sign out" aria-label="Sign out"><LogOut size={16}/></button></form>}
        </div>
      </div>
    </aside>
    <div className="shell-content">
      <header className="topbar">
        <div className="breadcrumbs"><button className="icon-button mobile-menu" onClick={() => setOpen(true)} aria-label="Open navigation" aria-expanded={open}><Menu size={21}/></button><span className="crumb-home">Workspace</span><span className="crumb-slash">/</span><strong>{active?.name ?? "Help & setup"}</strong></div>
        <Link className="button button-primary button-small" href={guest ? "/signup" : "/tenders/new"}><Plus size={17}/> <span>{guest ? "Create account" : "Upload tender"}</span></Link>
      </header>
      <main className="main-content" id="main-content">{children}</main>
      <footer className="footer"><span>BidBrief</span><span>For bid planning. Consult a qualified adviser for legal advice. The issuing organisation determines eligibility.</span></footer>
    </div>
  </div>;
}
