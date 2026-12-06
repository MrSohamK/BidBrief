import Link from "next/link";
import { FileCheck2 } from "lucide-react";
import { results, type Match, type Requirement } from "@/lib/domain";
import { Empty, ResultBadge, Source } from "./ui";

export function ResultSummary({ matches }: { matches: Match[] }) {
  return <div className="readiness-summary">{results.map(result => <div key={result}><ResultBadge result={result}/><strong>{matches.filter(match => match.result === result).length}</strong></div>)}</div>;
}

export function RequirementRows({ requirements, matches, report = false, documentHref = id => `/documents/${id}` }: {
  requirements: Requirement[]; matches?: Match[]; report?: boolean; documentHref?: (id: string) => string;
}) {
  const indexed = new Map(matches?.map(match => [match.requirement_id, match]));
  if (!requirements.length) return <Empty icon={FileCheck2} title="No requirements with usable evidence" description="Review the full PDF for eligibility and submission clauses."/>;

  return <div className="requirements-list">{requirements.map(requirement => {
    const match = indexed.get(requirement.id);
    return <article className="requirement" key={requirement.id}>
      <div className="requirement-title"><div><div className="eyebrow">{requirement.category.replaceAll("_", " ")}</div><h3>{requirement.title}</h3></div>{match && <ResultBadge result={match.result}/>}</div>
      <p>{requirement.description}</p>
      <Source evidence={requirement.evidence}/>
      {match && <div className="match-details">
        <h4>Company evidence</h4>
        {match.company_evidence.length ? match.company_evidence.map(item => <div className="company-evidence" key={item.id}>
          <strong>{item.label}</strong><p>{item.value}</p>
          <div>{report ? item.document_name : <Link className="text-link" href={documentHref(item.document_id)}>{item.document_name}</Link>} · {item.verification === "verified" ? "Verified" : "Needs review"}</div>
          <Source evidence={item}/>
        </div>) : <p>No supporting document was available for this comparison.</p>}
        <h4>Explanation</h4><p>{match.explanation}</p>
        <h4>Recommended next action</h4><p>{match.next_action}</p>
      </div>}
    </article>;
  })}</div>;
}
