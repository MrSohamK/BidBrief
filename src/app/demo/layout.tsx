import type { Metadata } from "next";
import { Shell } from "@/components/shell";
import { Notice } from "@/components/ui";
import { demoCompany } from "@/lib/demo";

export const metadata: Metadata = {
  title: "Guest workspace",
  description: "Explore a fictional tender, cited answers, and a bid-readiness report without signing up.",
};

export default function DemoLayout({ children }: { children: React.ReactNode }) {
  return <Shell name={demoCompany} guest>
    <div className="no-print"><Notice tone="info"><strong>Guest workspace.</strong> You’re exploring a fictional tender and company. Create an account to upload PDFs and save your work.</Notice></div>
    {children}
  </Shell>;
}
