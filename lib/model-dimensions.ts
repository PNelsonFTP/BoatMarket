import type { Listing } from "./types";
import { canonicalMake } from "./make-alias";

// Exact year and trim only. Never write reference dimensions into an ad's observed fields.
const dimensions = [
  {
    year: 2023,
    make: "Phoenix",
    model: "721 Pro XP",
    inches: 251,
    source: "Phoenix 2023 catalog",
    url: "https://www.phoenixbassboats.com/wp-content/uploads/2025/07/phoenix-catalog-2023.pdf#page=49",
  },
  {
    year: 2025,
    make: "Phoenix",
    model: "819 ZXL",
    inches: 236,
    source: "Phoenix 2025 catalog",
    url: "https://www.phoenixbassboats.com/wp-content/uploads/2025/07/phoenix-catalog-2025.pdf#page=53",
  },
  {
    year: 2016,
    make: "Nitro",
    model: "Z20",
    inches: 242,
    source: "BoatTEST 2016 model review",
    url: "https://boattest.com/boats/nitro/z20-2016",
  },
];
const key = (s: string) => s.toLowerCase().replace(/[\s-]+/g, "");
export function modelDimension(boat: Pick<Listing, "make" | "year" | "model">) {
  if (!boat.make || !boat.model || !boat.year) return;
  return dimensions.find(
    (d) =>
      d.year === boat.year &&
      key(d.make) === key(canonicalMake(boat.make)) &&
      key(d.model) === key(boat.model!),
  );
}
export function formatInches(n: number) {
  return Math.floor(n / 12) + " ft " + (n % 12) + " in";
}
