import type { Chunk } from "./domain";
import { keywordQuery } from "./tender-search";

const stopWords = new Set(["a", "an", "about", "and", "are", "be", "do", "for", "from", "how", "i", "in", "is", "it", "of", "on", "or", "the", "this", "to", "what", "when", "which", "with"]);

export function searchGuestTender(chunks: Chunk[], question: string, vectors: number[][], query: number[] | null) {
  const words = (text: string) => text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
  const terms = new Set(words(keywordQuery(question, Boolean(query))).filter(word => !stopWords.has(word)));
  const lexical = chunks.map((chunk, index) => ({
    index, score: new Set(words(chunk.body).filter(word => terms.has(word))).size,
  })).filter(item => item.score > 0);
  const semantic = query ? vectors.map((vector, index) => ({
    index, score: vector.reduce((score, value, i) => score + value * query[i], 0),
  })) : [];
  const scores = new Map<number, number>();
  for (const ranking of [lexical, semantic]) {
    ranking.sort((a, b) => b.score - a.score).slice(0, 18).forEach(({ index }, rank) =>
      scores.set(index, (scores.get(index) ?? 0) + 1 / (41 + rank)));
  }
  return [...scores].sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, 8).map(([index]) => chunks[index]);
}
