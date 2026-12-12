import { canonicalMake } from "./make-alias";
import { modelDimension } from "./model-dimensions";
import type { Listing } from "./types";

// This screen also runs on previously published ads, before their next reparse.
export function nonTargetType(title: string) {
  if (/\b(?:canoes?|kayaks?|paddleboards?|paddle boards?)\b/i.test(title))
    return "Paddle craft";
  if (/\bskiffs?\b/i.test(title)) return "Skiff";
  return null;
}

export function screenWarning(boat: Listing): string | null {
  const type = nonTargetType(boat.title);
  if (type) return type + " · check boat type";
  if (boat.specs.lengthWarning) return String(boat.specs.lengthWarning);
  if (boat.specs.powerWarning) return String(boat.specs.powerWarning);
  const stated = boat.title.match(
    /\b(\d{1,2}(?:\.\d+)?)\s*(?:ft\b|feet\b|foot\b|['’′])/i,
  );
  if (
    stated &&
    boat.length != null &&
    Math.abs(Number(stated[1]) - boat.length) >= 1
  )
    return "Title and listing lengths disagree";
  const reference = modelDimension(boat);
  if (
    reference &&
    boat.length != null &&
    Math.abs(reference.inches - 12 * boat.length) > 0.5
  )
    return "Model-year and advertised dimensions disagree";
  if (boat.specs.makeConflict) {
    // Older snapshots recorded a conflict between the source's suffix and the shorter hull name.
    const reported = String(boat.specs.makeReported ?? "").trim();
    const candidates = String(boat.specs.makeTitleCandidates ?? "")
      .split("|")
      .map((x) => x.trim());
    const make = canonicalMake(boat.make);
    if (
      !reported ||
      canonicalMake(reported) !== make ||
      !candidates.every((name) => name && canonicalMake(name) === make) ||
      ![reported, ...candidates].some((name) => canonicalMake(name) !== name)
    )
      return "Hull make needs confirmation";
  }
  return null;
}

export function buyingStatus(l: Listing) {
  const warning = screenWarning(l);
  const checks = [
    warning,
    l.length == null
      ? "length missing"
      : l.length === 21
        ? "verify exact length at 21 ft"
        : null,
    l.horsepower == null ? "power missing" : null,
    !l.price ? "request a price" : null,
    !l.category ? "boat type missing" : null,
    l.specs.salePending === true ? "sale pending" : null,
  ].filter(Boolean);
  if (l.price != null && l.price > 85000)
    return { bucket: "over" as const, reason: "Above $85,000" };
  if (checks.length)
    return { bucket: "review" as const, reason: checks.join(" · ") };
  return {
    bucket: "matches" as const,
    reason: l.price! <= 50000 ? "Within $50k target" : "Within $85k ceiling",
  };
}

// Evidence of fishing and towing equipment is a ranking signal, never a towing certification.
export function buyingScore(l: Listing) {
  const fishing = /Bass|fishing|Walleye|Deep-V/i.test(l.category || "");
  const ski = l.category === "Ski / wake / surf";
  const rigged =
    l.specs["equipment.fish_finder_sonar"] === true ||
    l.specs["equipment.rod_storage"] === true;
  const tow =
    /\b(?:ski (?:pylon|tow|pole)|tow (?:bar|pylon)|fish (?:and|&) ski)\b/i.test(
      l.title + " " + l.description,
    );
  const preferredPower =
    l.propulsion === "Outboard" &&
    l.horsepower != null &&
    l.horsepower >= 200 &&
    l.horsepower <= 250;
  return (
    (fishing ? 40 : 0) +
    (rigged ? 10 : 0) +
    (preferredPower ? 10 : 0) +
    (ski ? 30 : 0) +
    (tow ? 10 : 0) +
    (l.price && l.price <= 50000 ? 15 : 0)
  );
}
