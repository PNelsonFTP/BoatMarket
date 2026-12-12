import type { Filters } from "@/lib/types";
import { buyingFilters } from "@/lib/lake-holiday";

export function BuyingProfile({
  filters,
  onChange,
  onClose,
}: {
  filters: Filters;
  onChange: (next: Filters) => void;
  onClose: () => void;
}) {
  const profile = filters.buyingProfile;
  if (!profile) return null;
  return (
    <section className="buyer-panel" aria-label="Buying profile">
      <div className="section-heading">
        <strong>Lake Holiday buyer</strong>
        <button className="text-button" onClick={onClose}>
          Exit profile
        </button>
      </div>
      <div className="lake-presets" role="group" aria-label="Buying focus">
        {(["fishing", "ski"] as const).map((path) => (
          <button
            key={path}
            aria-pressed={profile.path === path}
            onClick={() =>
              onChange({ ...buyingFilters(path, profile.bucket), q: filters.q })
            }
          >
            {path === "fishing" ? "Fishing & towing" : "MasterCraft & peers"}
          </button>
        ))}
      </div>
      <p>
        150 hp minimum · 21 ft maximum · $50k target · $85k ceiling. Best fit
        favors fishing equipment and 200–250 hp outboards, then towing features.
        Verify capacity and towing suitability.
      </p>
      <div className="lake-presets" role="group" aria-label="Buying status">
        {(
          [
            ["matches", "Within budget"],
            ["review", "Verify details"],
            ["over", "Above $85k"],
          ] as const
        ).map(([bucket, label]) => (
          <button
            key={bucket}
            aria-pressed={profile.bucket === bucket}
            onClick={() =>
              onChange({ ...filters, buyingProfile: { ...profile, bucket } })
            }
          >
            {label}
          </button>
        ))}
      </div>
      {profile.bucket === "review" && (
        <p>
          Check missing facts, conflicting specifications and boats listed at
          exactly 21 ft before shortlisting. Quotes stay in private notes.
        </p>
      )}
    </section>
  );
}
