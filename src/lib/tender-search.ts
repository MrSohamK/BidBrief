// Search related terminology only when embeddings are unavailable. The answer
// selector still sees the original question and must cite the actual clause.
export function keywordQuery(question: string, hasVector: boolean) {
  if (hasVector) return question;
  let related = "";
  if (/\bworkmanship\b/i.test(question) && /\b(?:guarantees?|warrant(?:y|ies))\b/i.test(question)) {
    related = "defect defects liability";
  } else if (/\bdefects?[\s-]+liability\b/i.test(question)) {
    related = "workmanship warranty";
  }
  // The search RPC reads the first 600 characters. Preserve the user's terms.
  return related && question.length + related.length < 600 ? `${question} ${related}` : question;
}
