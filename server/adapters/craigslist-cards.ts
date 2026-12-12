import type { CheerioAPI } from "cheerio";
import type { CardObservation, CardObserver } from "./types";
import { parseNumber } from "./normalize";

const clean = (text: string) => text.replace(/\s+/g, " ").trim();

type Item = {
  name: string;
  image?: unknown;
  description?: string;
  offers?: {
    price?: string | number;
    availableAtOrFrom?: {
      address?: {
        addressLocality?: string;
        addressRegion?: string;
        postalCode?: string;
      };
      geo?: { latitude?: number; longitude?: number };
    };
  };
};

function safeLink(href: string | undefined, url: string) {
  if (!href || !URL.canParse(href, url)) return null;
  const u = new URL(href, url);
  if (
    u.protocol !== "https:" ||
    u.username ||
    u.password ||
    u.port ||
    !/(^|\.)craigslist\.org$/.test(u.hostname) ||
    !/^\/(?:view\/|[^?#]+\.html$)/.test(u.pathname)
  )
    return null;
  return u.href;
}

// An extra DOM card must not shift the join or inherit its neighbor's data.
// Never resolve ambiguous ties by array order, even if earlier cards matched.
export function matchCraigslistCards(
  $: CheerioAPI,
  url: string,
  onCard?: CardObserver,
) {
  const records = JSON.parse(
    $("#ld_searchpage_results").text(),
  ).itemListElement;
  if (!Array.isArray(records))
    throw new Error("Missing Craigslist structured inventory");
  const index = new Map<string, Item[]>();
  for (const record of records) {
    const item = record?.item as Item | undefined;
    if (!item || typeof item.name !== "string") continue;
    const key = clean(item.name);
    const group = index.get(key) || [];
    group.push(item);
    index.set(key, group);
  }
  const cards = $(".cl-static-search-result")
    .toArray()
    .map((el) => {
      const card = $(el);
      const title = clean(card.find(".title").first().text());
      const link = safeLink(card.find("a[href]").first().attr("href"), url);
      const priceText = clean(card.find(".price").first().text());
      const price = /^\$\s*[\d,]+(?:\.\d\d)?$/.test(priceText)
        ? parseNumber(priceText)
        : null;
      const locality = clean(card.find(".location").first().text());
      const report = (outcome: CardObservation["outcome"]) =>
        onCard?.({ page: url, url: link, title, price, locality, outcome });
      const sameTitle = index.get(title) || [];
      const candidates = sameTitle.filter(
        (item) => price == null || Number(item.offers?.price) === price,
      );
      const local = candidates.filter(
        (item) =>
          locality &&
          clean(
            item.offers?.availableAtOrFrom?.address?.addressLocality || "",
          ).toLowerCase() === locality.toLowerCase(),
      );
      const matches = local.length ? local : candidates;
      return {
        title,
        link,
        report,
        sameTitle,
        candidates,
        local,
        item: matches.length === 1 ? matches[0] : null,
      };
    });
  // A card with a precise locality may claim an otherwise ambiguous match.
  const claims = new Map<Item, { all: number; local: number }>();
  for (const { link, item, local } of cards) {
    if (!link || !item) continue;
    const count = claims.get(item) || { all: 0, local: 0 };
    count.all++;
    if (local.length) count.local++;
    claims.set(item, count);
  }
  return cards.flatMap(
    ({ title, link, item, report, sameTitle, candidates, local }) => {
      if (!link || !title) {
        report("invalid-card");
        return [];
      }
      if (
        /\b(?:wanted|want to buy|we buy|clearance|storage|winteriz|boat lift|boat trailer winch|boat motor|outboard motor|marine clean|boat parts)\b/i.test(
          title,
        ) &&
        !/with|w\//i.test(title)
      ) {
        report("excluded");
        return [];
      }
      const count = item && claims.get(item);
      if (
        !item ||
        !count ||
        (count.all > 1 && (!local.length || count.local !== 1))
      ) {
        report(
          !sameTitle.length
            ? "unmatched-title"
            : !candidates.length
              ? "price-mismatch"
              : "ambiguous",
        );
        return [];
      }
      report("accepted");
      return [{ title, link, item }];
    },
  );
}
