import { createHash } from "node:crypto";
import type { Listing } from "../lib/types";

// Keep the original generation intact. Clones preserve the shape of real IDs,
// URL-based source identities and relationships within each synthetic cohort.
export function growthListings(
  original: Listing[],
  count = Math.ceil(original.length * 1.25),
  sample: "even" | "first" | "last" | "active" = "even",
) {
  if (
    !original.length ||
    !Number.isSafeInteger(count) ||
    count < original.length ||
    count > 10000
  )
    throw new Error(
      "Growth simulation requires a non-empty inventory and at most 10,000 rows",
    );
  const active =
    sample === "active"
      ? original.filter((row) => row.status === "active")
      : [];
  const pool = active.length ? active : original;
  const extra = count - original.length;
  return original.concat(
    Array.from({ length: extra }, (_, i) => {
      const cohort = Math.floor(i / pool.length);
      const index = i % pool.length;
      const width = Math.min(pool.length, extra - cohort * pool.length);
      const source =
        pool[
          sample === "last"
            ? pool.length - width + index
            : sample === "even"
              ? Math.floor((index * pool.length) / width)
              : index
        ];
      const synthetic = (key: string, length = key.length) => {
        const hash = createHash("sha256")
          .update(JSON.stringify([cohort, key]))
          .digest("hex");
        return hash
          .repeat(Math.ceil(Math.max(16, length) / hash.length))
          .slice(0, Math.max(16, length));
      };
      const prefix = "https://example.invalid/";
      const sourceUrl =
        prefix +
        synthetic(source.sourceUrl, source.sourceUrl.length - prefix.length);
      return {
        ...source,
        id: synthetic(source.id),
        sourceUrl,
        sourceListingId:
          source.sourceListingId === source.sourceUrl
            ? sourceUrl
            : synthetic(source.sourceListingId),
        groupId: source.groupId ? synthetic(source.groupId) : null,
        vesselId: source.vesselId ? synthetic(source.vesselId) : null,
      };
    }),
  );
}
