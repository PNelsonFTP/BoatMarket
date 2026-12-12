import { listingPhotoCount } from "./snapshot-catalog";
import { canonicalMake } from "./make-alias";
import { compileKeywords } from "./keywords";
import {
  buyingScore,
  buyingStatus,
  screenWarning,
  nonTargetType,
} from "./boat-screen";
import { FIELD_MAP } from "./catalog";
import { groupingForMembers } from "./grouping";
import { matchesDrivingFilter } from "./routing";
import {
  type Listing,
  type Filters,
  type BoatResult,
  type Criterion,
} from "./types";
export const DAY = 86400000;
export function distanceMiles(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
) {
  const rad = Math.PI / 180;
  const dlat = (b.lat - a.lat) * rad,
    dlng = (b.lng - a.lng) * rad;
  const h =
    Math.sin(dlat / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dlng / 2) ** 2;
  return (
    3958.7613 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(Math.max(0, 1 - h)))
  );
}
export function priceDrop(l: Listing, days = 90, now = Date.now()) {
  if (l.price == null) return null;
  const cutoff = now - days * DAY;
  const history = l.priceHistory
    .filter((p) => Date.parse(p.at) <= now)
    .sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  const baseline =
    history.filter((p) => Date.parse(p.at) <= cutoff).at(-1) ??
    history.find((p) => Date.parse(p.at) > cutoff);
  if (!baseline) return null;
  const amount = Math.max(0, baseline.price - l.price);
  return {
    amount,
    percent: baseline.price > 0 ? (amount / baseline.price) * 100 : 0,
  };
}
export function fieldValue(
  l: Listing,
  key: string,
  f: Filters,
  now = Date.now(),
): unknown {
  switch (key) {
    case "contains":
    case "excludes":
      return `${l.title} ${l.description}`;
    case "pricePerFoot":
      return l.price != null && l.length ? l.price / l.length : null;
    case "priceDrop":
      return priceDrop(l, f.dropWindowDays, now)?.amount;
    case "priceDropPercent":
      return priceDrop(l, f.dropWindowDays, now)?.percent;
    case "reduced": {
      const drop = priceDrop(l, f.dropWindowDays, now);
      return drop == null ? null : drop.amount > 0;
    }
    case "listingAge":
      return Math.max(0, (now - Date.parse(l.firstSeenAt)) / DAY);
    case "daysOnMarket":
      return (
        l.specs.daysOnMarket ??
        Math.max(0, (now - Date.parse(l.firstSeenAt)) / DAY)
      );
    case "photoCount":
      return listingPhotoCount(l);
    case "hasPrice":
      return l.price != null;
    case "distance": {
      const lat = f.locationTarget === "seller" ? l.sellerLat : l.lat;
      const lng = f.locationTarget === "seller" ? l.sellerLng : l.lng;
      return f.reference && lat != null && lng != null
        ? distanceMiles(f.reference, { lat, lng })
        : null;
    }
    default:
      return key in l ? l[key as keyof Listing] : l.specs[key];
  }
}
export function isActive(c: Criterion) {
  return (
    c.min != null ||
    c.max != null ||
    !!c.values?.length ||
    !!c.text?.trim() ||
    c.bool != null ||
    c.excludeUnknown === true
  );
}
function check(
  value: unknown,
  c: Criterion,
  key: string,
  excludeUnknown: boolean,
) {
  if (value == null || value === "")
    return !(excludeUnknown || c.excludeUnknown);
  if (c.min != null && (typeof value !== "number" || value < c.min))
    return false;
  if (c.max != null && (typeof value !== "number" || value > c.max))
    return false;
  if (
    c.values?.length &&
    !c.values.some((v) =>
      key === "make"
        ? canonicalMake(v).toLowerCase() ===
          canonicalMake(String(value)).toLowerCase()
        : v.toLowerCase() === String(value).toLowerCase(),
    )
  )
    return false;
  if (c.bool != null && value !== c.bool) return false;
  if (c.text?.trim()) {
    const found =
      (key === "make" &&
        canonicalMake(String(value))
          .toLowerCase()
          .includes(canonicalMake(c.text).toLowerCase())) ||
      String(value).toLowerCase().includes(c.text.trim().toLowerCase());
    if (key === "excludes" ? found : !found) return false;
  }
  return true;
}
// Compile filters once per query. Keep the caller-supplied time fixed across matching and sorting.
function query(f: Filters, now: number) {
  const keywords = f.q.trim() ? compileKeywords(f.q) : null;
  const criteria = Object.entries(f.criteria)
    .filter(([key, c]) => FIELD_MAP[key] && isActive(c))
    .map(([key, c]) => {
      if (key === "make" && c.values?.length) {
        const makes = new Set(
          c.values.map((x) => canonicalMake(x).toLowerCase()),
        );
        return (l: Listing) =>
          (!l.make || makes.has(canonicalMake(l.make).toLowerCase())) &&
          check(l.make, { ...c, values: undefined }, key, f.excludeUnknown);
      }
      if (key === "category" && f.buyingProfile)
        return (l: Listing) =>
          check(nonTargetType(l.title) ?? l.category, c, key, f.excludeUnknown);
      return (l: Listing) =>
        check(fieldValue(l, key, f, now), c, key, f.excludeUnknown);
    });
  return (l: Listing) => {
    if (!matchesDrivingFilter(l, f, now)) return -1;
    for (const accept of criteria) if (!accept(l)) return -1;
    if (f.screenConflicts && screenWarning(l)) return -1;
    if (
      f.buyingProfile &&
      ((l.horsepower != null && l.horsepower < 150) ||
        (l.length != null && l.length > 21) ||
        buyingStatus(l).bucket !== f.buyingProfile.bucket)
    )
      return -1;
    if (f.areas.length) {
      const lat = f.locationTarget === "seller" ? l.sellerLat : l.lat,
        lng = f.locationTarget === "seller" ? l.sellerLng : l.lng,
        state = f.locationTarget === "seller" ? l.specs.sellerState : l.state;
      const inside = f.areas.some((a) => {
        if (a.kind === "states")
          return state == null
            ? !(f.excludeUnknownLocation || f.excludeUnknown)
            : a.states?.some(
                (s) => s.toUpperCase() === String(state).toUpperCase(),
              );
        if (lat == null || lng == null)
          return !(f.excludeUnknownLocation || f.excludeUnknown);
        if (a.kind === "radius")
          return (
            distanceMiles({ lat, lng }, { lat: a.lat!, lng: a.lng! }) <=
            a.radius!
          );
        return (
          a.bbox &&
          lat >= a.bbox[0] &&
          lng >= a.bbox[1] &&
          lat <= a.bbox[2] &&
          lng <= a.bbox[3]
        );
      });
      if (!inside) return -1;
    }
    const r = f.ruleSet;
    if (r) {
      const ex = r.excludeUnknown || f.excludeUnknown;
      if (
        r.maxLengthExclusive &&
        r.maxLength != null &&
        l.length != null &&
        l.length >= r.maxLength
      )
        return -1;
      for (const [key, max] of [
        ["length", r.maxLength],
        ["horsepower", r.maxHp],
        ["loadedWeight", r.maxLoadedWeight],
      ] as const) {
        if (max != null && !check(fieldValue(l, key, f, now), { max }, key, ex))
          return -1;
      }
      if (
        r.allowedPropulsion?.length &&
        !check(l.propulsion, { values: r.allowedPropulsion }, "propulsion", ex)
      )
        return -1;
      if (r.excludedCategories?.length) {
        if (l.category == null && ex) return -1;
        if (l.category && r.excludedCategories.includes(l.category)) return -1;
      }
    }
    return keywords ? keywords(l) : 0;
  };
}
export function matches(l: Listing, f: Filters, now = Date.now()) {
  return query(f, now)(l) >= 0;
}
export function filterAds(listings: Listing[], f: Filters, now = Date.now()) {
  const score = query(f, now);
  return listings.filter((l) => score(l) >= 0);
}
export function countGroups(listings: Listing[], f: Filters, now = Date.now()) {
  return new Set(filterAds(listings, f, now).map((l) => l.groupId || l.id))
    .size;
}
// A search index belongs to one immutable inventory revision. No cached match or date decisions.
export function groupIndex(listings: Listing[]) {
  const members = new Map<string, Listing[]>();
  for (const l of listings) {
    if (!l.groupId) continue;
    const group = members.get(l.groupId);
    if (group) group.push(l);
    else members.set(l.groupId, [l]);
  }
  return members;
}
export function searchListings(
  listings: Listing[],
  f: Filters,
  now = Date.now(),
  members = groupIndex(listings),
): BoatResult[] {
  const score = query(f, now);
  const groups = new Map<string, Listing>();
  const ranks = new Map<string, number>();
  for (const l of listings) {
    const rank = score(l);
    if (rank < 0) continue;
    const k = l.groupId || l.id,
      prev = groups.get(k);
    if (
      !prev ||
      (l.price != null && (prev.price == null || l.price < prev.price))
    )
      groups.set(k, l);
    if (f.q) ranks.set(k, Math.max(rank, ranks.get(k) ?? 0));
  }
  const results: BoatResult[] = [...groups.values()].map((l) => {
    const ads = (l.groupId && members.get(l.groupId)) || [l];
    if (f.sort === "best-fit") ranks.set(l.groupId || l.id, buyingScore(l));
    return {
      ...l,
      sourceLinks: ads.map(({ id, source, sourceUrl: url, price }) => ({
        id,
        source,
        url,
        price,
      })),
      grouping: groupingForMembers(ads),
      distance: fieldValue(l, "distance", f, now) as number | undefined,
    };
  });
  const asc = (a: unknown, b: unknown) =>
    a == null ? (b == null ? 0 : 1) : b == null ? -1 : Number(a) - Number(b);
  const compare = (a: BoatResult, b: BoatResult) => {
    if (
      f.sort === "best-fit" ||
      f.sort === "relevance" ||
      (f.q && f.sort === "newest" && !f.explicitSort)
    ) {
      const delta =
        (ranks.get(b.groupId || b.id) ?? 0) -
        (ranks.get(a.groupId || a.id) ?? 0);
      if (delta) return delta;
      if (f.sort === "best-fit") return asc(a.distance, b.distance);
    }
    switch (f.sort) {
      case "price-asc":
        return asc(a.price, b.price);
      case "price-desc":
        return asc(
          a.price == null ? null : -a.price,
          b.price == null ? null : -b.price,
        );
      case "distance":
        return asc(a.distance, b.distance);
      case "hours":
        return asc(a.engineHours, b.engineHours);
      case "year":
        return asc(
          a.year == null ? null : -a.year,
          b.year == null ? null : -b.year,
        );
      case "days":
        return asc(
          fieldValue(a, "daysOnMarket", f, now),
          fieldValue(b, "daysOnMarket", f, now),
        );
      case "price-per-foot":
        return asc(
          fieldValue(a, "pricePerFoot", f, now),
          fieldValue(b, "pricePerFoot", f, now),
        );
      default:
        return Date.parse(b.firstSeenAt) - Date.parse(a.firstSeenAt);
    }
  };
  results.sort((a, b) => compare(a, b) || a.id.localeCompare(b.id));
  return results;
}
export function median(values: number[]) {
  if (!values.length) return null;
  const a = [...values].sort((x, y) => x - y);
  const m = Math.floor(a.length / 2);
  return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
}
