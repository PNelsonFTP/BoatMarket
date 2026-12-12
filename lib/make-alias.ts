// Match only complete hull names. Keep the dealer's original string and ad identity.
const aliases: Record<string, string> = {
  "ranger boats": "Ranger",
  ranger: "Ranger",
  "phoenix bass boats": "Phoenix",
  phoenix: "Phoenix",
  "bass cat boats": "Bass Cat",
  "bass cat": "Bass Cat",
  basscat: "Bass Cat",
  "master craft": "MasterCraft",
  mastercraft: "MasterCraft",
  tigé: "Tige",
  tige: "Tige",
};
export function canonicalMake(value?: string | null): string {
  const name = value?.trim() ?? "";
  const key = name.toLowerCase().replace(/[\s-]+/g, " ");
  return Object.hasOwn(aliases, key) ? aliases[key] : name;
}
