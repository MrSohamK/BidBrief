import { formatINR, type CompanyEvidence, type Fact, type Finding, type Match, type Qualifiers, type Requirement } from "./domain";

const canonical = (value: string | null | undefined) => (value ?? "").normalize("NFKC").toLowerCase().replace(/[–—]/g, "-").replace(/[^a-z0-9-]+/g, " ").trim();
const includesValue = (quote: string, value: string | null) => Boolean(value && (" " + canonical(quote) + " ").includes(" " + canonical(value) + " "));

function sourceYear(quote: string, year: string | null) {
  if (!year) return false;
  const [first, last] = year.split("-");
  if ((Number(first) + 1).toString().slice(-2) !== last) return false;
  return new RegExp(`\\b${first}\\s*[-–—/]\\s*(?:${Number(first) + 1}|${last})\\b`).test(quote);
}

function sourceAmount(quote: string, amount: number | null) {
  if (amount === null) return false;
  const combined = /(?:₹\s*|\b(?:INR|Rs\.?)\s*)(\d[\d,]*(?:\.\d+)?)\s*(crores?|cr\b|lakhs?|lacs?)?|(\d[\d,]*(?:\.\d+)?)\s*(crores?|lakhs?|lacs?)\b/gi;
  const values = Array.from(quote.matchAll(combined), match => {
    const unit = (match[2] || match[4] || "").toLowerCase();
    const scale = unit.startsWith("cr") ? 1e7 : unit ? 1e5 : 1;
    return Math.round(Number((match[1] || match[3]).replaceAll(",", "")) * scale * 100) / 100;
  });
  return values.length === 1 && values[0] === amount;
}

const countWords = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];

function sourceCount(quote: string, count: number | null, exhaustive = false) {
  if (count === null) return false;
  const words = countWords[count] ? `(?:${count}|${countWords[count]})` : String(count);
  const projects = `(?:${words}\\s+(?:\\(\\d+\\)\\s+)?(?:successfully\\s+)?completed|completed\\s+${words})`;
  // For a negative decision the completeness statement must describe the count.
  // "All payments received" elsewhere in a certificate does not suffice.
  const prefix = exhaustive ? "(?:complete list|total|all)\\b\\s*[:–-]?\\s*(?:of\\s+)?" : "";
  return new RegExp(`\\b${prefix}${projects}\\b`, "i").test(quote);
}

function turnoverSupported(qualifiers: Qualifiers, quote: string) {
  return /\b(?:turnover|revenue from operations)\b/i.test(quote) && sourceYear(quote, qualifiers.fiscalYear) &&
    sourceAmount(quote, qualifiers.amount) && !/\b(?:average|aggregate|projected|estimated|unaudited|provisional|group|consolidated|or)\b/i.test(quote);
}

// The model can return the work type alone or include the noun "projects".
// Expand only the exact phrase in the evidence. A bare "road" cannot turn
// "completed rural road projects" into "completed road projects".
export function projectScope(scope: string | null, quote: string) {
  if (!scope || !includesValue(quote, scope)) return scope;
  const work = scope.replace(/^(?:successfully\s+)?completed\s+/i, "").trim();
  if (!work) return scope;
  if (!/\bprojects?$/i.test(work) && includesValue(quote, `completed ${work} projects`)) {
    return `${work} projects`;
  }
  return work;
}

function experienceSupported(qualifiers: Qualifiers, quote: string) {
  return sourceCount(quote, qualifiers.count) && includesValue(quote, qualifiers.scope) && includesValue(quote, qualifiers.period) &&
    !/\b(?:or|alternative|subcontracted|ongoing)\b/i.test(quote);
}

function exhaustiveProjectCount(fact: Fact) {
  const { quote } = fact.evidence;
  const { complete, count } = fact.facts;
  const qualified = /\b(?:not|isn['’]t|aren['’]t|incomplete|partial|pending|sample|examples?|selected|subset|excluding|excludes?|at least|non[- ]?exhaustive)\b/i;
  return complete && !qualified.test(quote) && sourceCount(quote, count, true);
}

// A clause can need human review even when its project scope is clear.
// Keep uncertain records and alternatives visible. Only rule out a different
// work type when both quoted scopes are explicit and have no subject in common.
function relevantToProjectReview(requirement: Requirement, fact: Fact) {
  const { rule, evidence } = requirement;
  const provided = fact.facts.scope;
  if (requirement.category !== "experience" || rule.kind !== "review" || !rule.scope || !provided ||
      !includesValue(evidence.quote, rule.scope) || !includesValue(fact.evidence.quote, provided)) return true;
  const subject = (scope: string) => canonical(scope).split(" ").filter(word =>
    !/^(?:completed|successfully|projects?|works?|contracts?|similar|of|the|and|for)$/.test(word));
  const wanted = subject(rule.scope);
  const actual = subject(provided);
  const sentence = evidence.quote.split(/[.!?]/).find(part => includesValue(part, rule.scope));
  if (!sentence || !sourceCount(sentence, rule.count) || /\b(?:or|either|alternative|equivalent)\b/i.test(sentence)) return true;
  return !wanted.length || !actual.length || wanted.some(word => actual.includes(word));
}

export function deriveRequirement(finding: Finding): Requirement["rule"] {
  const quote = finding.evidence.quote;
  const { qualifiers, rule, category } = finding;
  const min = /\b(?:minimum|at least|not less than|greater than or equal to)\b/i.test(quote);
  const alternative = /\b(?:or|exempt|relaxation|otherwise|if applicable|either|unless|subject to)\b/i.test(quote);
  let kind: Finding["rule"] = "review";
  if (rule === "annual_turnover_min" && category === "turnover" && min && !alternative && turnoverSupported(qualifiers, quote)) kind = rule;
  if (rule === "completed_projects_min" && category === "experience" && min && !alternative && experienceSupported(qualifiers, quote)) kind = rule;
  if (rule === "exact_identifier" && category === "registration" && !alternative && !qualifiers.period &&
      /\b(?:must|required|shall|mandatory)\b/i.test(quote) && /\b(?:gstin|udyam|cin)\b/i.test(qualifiers.identifier ?? "") &&
      includesValue(quote, qualifiers.identifier) && !/\b(?:valid|current|expiry|issued before)\b/i.test(quote)) kind = rule;
  return { ...qualifiers, kind };
}

const profileKey: Record<string, string> = {
  turnover: "turnover", experience: "experience", technical: "capabilities", certification: "certifications",
  registration: "registration", identity: "gst", incorporation: "incorporation",
};

export function compareRequirements(
  requirements: Requirement[],
  facts: Fact[],
  documents: Record<string, string>,
  profile: Record<string, string> = {},
  incompleteTender = false,
): Match[] {
  return requirements.map(requirement => {
    const { rule } = requirement;
    const relevant = facts.filter(fact => fact.verification !== "rejected" && relevantToProjectReview(requirement, fact) &&
      (fact.category === requirement.category || (requirement.category === "registration" && fact.category === "identity")));
    const evidence = (items: Fact[]): CompanyEvidence[] => items.slice(0, 12).map(fact => ({
      ...fact.evidence, id: fact.id, document_id: fact.document_id, document_name: documents[fact.document_id] ?? "Company document",
      label: fact.label, value: fact.value, verification: fact.verification,
    }));
    const answer = (result: Match["result"], explanation: string, next_action: string, items = relevant): Match =>
      ({ requirement_id: requirement.id, result, explanation, next_action, company_evidence: evidence(items) });
    const profileNote = profile[profileKey[requirement.category]] ||
      (requirement.category === "registration" && (profile.gst || profile.udyam));
    const missing = () => profileNote
      ? answer("NEEDS VERIFICATION", "The company profile contains an unverified entry. The comparison could not find equivalent verified document evidence.", "Upload the supporting record and verify the extracted fact.", [])
      : answer("NOT PROVIDED", "No relevant document evidence is available for this requirement.", "Upload the supporting document and verify the extracted information.", []);

    if (rule.kind === "annual_turnover_min") {
      const candidates = relevant.filter(fact => !fact.facts.fiscalYear || fact.facts.fiscalYear === rule.fiscalYear);
      if (!candidates.length) return missing();
      const supported = candidates.filter(fact => fact.verification === "verified" &&
        fact.facts.fiscalYear === rule.fiscalYear && turnoverSupported(fact.facts, fact.evidence.quote));
      const amounts = new Set(supported.flatMap(fact => fact.facts.amount ?? []));
      if (incompleteTender || supported.length !== candidates.length || amounts.size !== 1 || rule.amount === null) {
        return answer("NEEDS VERIFICATION", "The tender text or the company records for this financial year are incomplete, unconfirmed, or inconsistent.", "Check the full clause and reconcile the annual turnover against the verified financial statement.", candidates);
      }
      const [amount] = amounts;
      const threshold = rule.amount;
      return amount >= threshold
        ? answer("MEETS", `Verified FY ${rule.fiscalYear} turnover of ${formatINR(amount)} reaches the ${formatINR(threshold)} minimum.`, "Include the verified financial statement with the bid.", supported)
        : answer("DOES NOT MEET", `Verified FY ${rule.fiscalYear} turnover of ${formatINR(amount)} is below the ${formatINR(threshold)} minimum.`, "Review the full tender for any applicable exemptions or alternate criteria.", supported);
    }

    if (rule.kind === "completed_projects_min") {
      // Saved records may predate scope normalization at extraction time.
      const scope = canonical(projectScope(rule.scope, requirement.evidence.quote));
      const sameScope = (fact: Fact) => canonical(projectScope(fact.facts.scope, fact.evidence.quote)) === scope;
      const candidates = relevant.filter(fact =>
        (!fact.facts.scope || sameScope(fact)) &&
        (!fact.facts.period || !includesValue(fact.evidence.quote, fact.facts.period) ||
          canonical(fact.facts.period) === canonical(rule.period)));
      if (!candidates.length) return missing();
      const supported = candidates.filter(fact => fact.verification === "verified" &&
        sameScope(fact) && canonical(fact.facts.period) === canonical(rule.period) &&
        experienceSupported(fact.facts, fact.evidence.quote));
      const counts = new Set(supported.flatMap(fact => fact.facts.count ?? []));
      if (rule.count !== null && !incompleteTender && supported.length === candidates.length && counts.size === 1) {
        const [count] = counts;
        if (count >= rule.count) return answer("MEETS", `Verified evidence lists ${count} matching completed projects against a minimum of ${rule.count}.`, "Include the verified project completion evidence.", supported);
        const exhaustive = supported.every(exhaustiveProjectCount);
        if (exhaustive) return answer("DOES NOT MEET", `The complete verified record shows ${count} matching completed projects against a minimum of ${rule.count}.`, "Check for a permitted alternative in the full tender.", supported);
      }
      return answer("NEEDS VERIFICATION", "The project count, scope, period, or completeness needs confirmation.", "Verify the tender clause and reconcile the completed project records for the same scope and period.", candidates);
    }

    if (rule.kind === "exact_identifier") {
      const candidates = relevant.filter(fact => !fact.facts.identifier || canonical(fact.facts.identifier) === canonical(rule.identifier));
      if (!candidates.length) return missing();
      const supported = candidates.filter(fact => fact.verification === "verified" && canonical(fact.facts.identifier) === canonical(rule.identifier) &&
        includesValue(fact.evidence.quote, rule.identifier) && /\b(?:registration|registered|certificate)\b/i.test(fact.evidence.quote) &&
        !/\b(?:not|never|no\s+(?:valid\s+)?(?:gstin|udyam|cin|registration|certificate)|unregistered|revoked|invalid|cancell?ed|expired|application|pending|suspended)\b/i.test(fact.evidence.quote));
      const values = new Set(supported.map(fact => canonical(fact.value)));
      if (!incompleteTender && supported.length === candidates.length && values.size === 1) {
        return answer("MEETS", "The matching registration is supported by a verified document.", "Include the verified registration in your submission.", supported);
      }
      return answer("NEEDS VERIFICATION", "The registration is unconfirmed or the records disagree.", "Check the underlying registration and its applicability to this tender.", candidates);
    }

    if (!relevant.length) return missing();
    return answer("NEEDS VERIFICATION", "This clause requires a manual review of applicability, supporting evidence, or its interpretation.", "Compare the cited clause with the supporting documents and confirm any exemptions with the issuing organisation.");
  });
}
