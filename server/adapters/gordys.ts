import * as cheerio from "cheerio";
import type { Listing } from "../../lib/types";
import type { SourceConfig } from "./types";
import { normalizeListing, parseNumber } from "./normalize";

const branches = new Map([
  ["location-fox-lake-il", { city: "Fox Lake", state: "IL" }],
  ["location-fontana-on-lake-geneva-wi", { city: "Fontana", state: "WI" }],
]);
const categories = new Map([
  ["boat-type-bowrider", "Bowrider"],
  ["boat-type-ski-and-wakeboard-boat", "Ski / wake / surf"],
  ["boat-type-pontoon", "Pontoon"],
]);
const clean = (value: string) => value.replace(/\s+/g, " ").trim();

// The current site publishes WordPress posts. Its IDs are unrelated to the
// legacy feed's numeric IDs. Existing HIN reconciliation handles relistings.
export function canonicalGordys(
  html: string,
  url: string,
  config: SourceConfig,
) {
  const $ = cheerio.load(html);
  const rows: Listing[] = [];
  $(".type-boat.status-publish").each((_, el) => {
    const card = $(el);
    const tags = (card.attr("class") || "").split(/\s+/);
    const post = tags.find((t) => /^post-\d+$/.test(t));
    const link = card.children("a[href]").first();
    const href = link.attr("href");
    if (!post || !href || !URL.canParse(href, url)) return;
    const target = new URL(href, url);
    if (
      target.origin !== "https://gordysboats.com" ||
      target.username ||
      target.password ||
      !/^\/boat\/[\w-]+\/?$/.test(target.pathname)
    )
      return;
    const title = clean(
      link.find(".elementor-widget-theme-post-title").first().text(),
    );
    if (!title || tags.some((t) => /^boat-type-(trailer|lift|motor)/.test(t)))
      return;
    const headings = link
      .find("p.elementor-heading-title")
      .map((_, e) => clean($(e).text()))
      .get();
    const hin = headings
      .map((t) => t.match(/^HIN:\s*([A-Z0-9]{12})$/i)?.[1])
      .find(Boolean);
    const price = headings.find((t) => /^\$[\d,]+(?:\.\d\d)?$/.test(t));
    const sold =
      headings.some((t) => /^sold$/i.test(t)) ||
      tags.includes("condition-sold");
    const pending = headings.some((t) => /^(sale )?pending$/i.test(t));
    const branch = tags.map((t) => branches.get(t)).filter(Boolean);
    const brand = tags
      .find((t) => /^brand-[a-z0-9-]+$/.test(t))
      ?.slice(6)
      .replaceAll("-", " ");
    const prefix = title.match(
      /^((?:19|20)\d\d)\s+(?:(\d+(?:\.\d+)?\s*['′’](?:\s*\d{1,2}\s*["″”])?)\s+)?/,
    );
    const rest = title.slice(prefix?.[0].length || 0);
    const make =
      brand && (rest + " ").toLowerCase().startsWith(brand + " ")
        ? rest.slice(0, brand.length)
        : undefined;
    const image = link.find("img").first().attr("src");
    rows.push(
      normalizeListing(
        {
          title,
          url: target.origin + target.pathname,
          sourceListingId: "wp-" + post.slice(5),
          year: prefix?.[1],
          length: prefix?.[2],
          make,
          model: make ? rest.slice(make.length).trim() || undefined : undefined,
          price: parseNumber(price) || null,
          photos: image ? [image] : [],
          status: sold ? "sold" : "active",
          sellerName: config.name,
          sellerType: "Dealer",
          category: tags.map((t) => categories.get(t)).find(Boolean),
          condition: tags.includes("condition-new")
            ? "New"
            : tags.includes("condition-used")
              ? "Used"
              : undefined,
          ...(branch.length === 1 ? branch[0] : {}),
          specs: {
            ...(hin ? { hin } : {}),
            ...(pending
              ? { availability: "Sale pending", salePending: true }
              : {}),
            locationBasis:
              "Advertised dealer branch. Confirm actual storage location.",
          },
        },
        config.name,
        url,
      ),
    );
  });
  return rows;
}

export function gordysPages($: cheerio.CheerioAPI, base: URL) {
  const pages: string[] = [];
  $("a[href]").each((_, el) => {
    const href = $(el).attr("href")!;
    if (!URL.canParse(href, base)) return;
    const next = new URL(href, base);
    if (next.origin !== base.origin || next.username || next.password) return;
    if (/^\/boats\/page\/[1-9]\d*\/?$/.test(next.pathname) && !next.search)
      pages.push(next.origin + next.pathname);
    else if (
      next.pathname === "/boats/" &&
      /^\?(?:paged|e-page-[a-z0-9]+)=[1-9]\d*$/.test(next.search)
    )
      pages.push(next.origin + next.pathname + next.search);
  });
  return [...new Set(pages.filter((p) => p !== base.href))];
}
