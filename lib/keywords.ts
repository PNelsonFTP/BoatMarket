import { canonicalMake } from "./make-alias";
import type { Listing } from "./types";

function words(input: string) {
  return input
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .replace(/\bmaster craft\b/g, "mastercraft")
    .replace(/\bbasscat\b/g, "bass cat");
}
const padded = (value: string) => " " + words(value) + " ";
type Fields = {
  identity: string;
  title: string;
  description: string;
  city: string;
};
const index = new WeakMap<Listing, Fields>();
function fields(l: Listing) {
  let value = index.get(l);
  if (!value) {
    value = {
      identity: padded(canonicalMake(l.make) + " " + (l.model ?? "")),
      title: padded(l.title),
      description: padded(l.description),
      city: padded(l.city ?? ""),
    };
    index.set(l, value);
  }
  return value;
}
// Phrases must occur in one field. A leading minus excludes a term or phrase.
export function compileKeywords(input: string) {
  const positive: string[] = [],
    negative: string[] = [];
  const text = input.replace(/\bmaster[ \t-]+craft\b/gi, "MasterCraft");
  for (const part of text.matchAll(/(?:^|\s)(-?)(?:"([^"]*)"|(\S+))/g)) {
    const token = words(part[2] ?? part[3]);
    if (!token) continue;
    const terms = part[2] !== undefined || part[1] ? [token] : token.split(" ");
    for (const term of terms)
      (part[1] ? negative : positive).push(" " + term + " ");
  }
  return (l: Listing) => {
    const f = fields(l);
    const relevance = (term: string) =>
      f.identity.includes(term)
        ? 4
        : f.title.includes(term)
          ? 2
          : f.city.includes(term) || f.description.includes(term)
            ? 1
            : 0;
    if (negative.some(relevance)) return -1;
    let score = 0;
    for (const term of positive) {
      const weight = relevance(term);
      if (!weight) return -1;
      score += weight;
    }
    return score;
  };
}
