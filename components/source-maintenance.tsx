"use client";
import { useState } from "react";
import { api, type Connection } from "@/lib/client";
import type {
  SourceCoverageSummary,
  previewYield,
  readSourceCoverage,
} from "@/server/source-coverage";

type CoverageReport = Awaited<ReturnType<typeof readSourceCoverage>>;
type Review = {
  impact: ReturnType<typeof previewYield>;
  coverage: SourceCoverageSummary;

  reviewHash: string;
  applyAllowed: boolean;
  message: string;
  quality: {
    counts: { parsed: number; previous: number };
    coverage: Record<string, number>;
    issues: string[];
    changes: {
      id: string;
      kind: string;
      fields: { field: string; before: unknown; after: unknown }[];
    }[];
  };
  preview: { id: string; title: string }[];
};
function CoverageDetails({ coverage }: { coverage: SourceCoverageSummary }) {
  const { cards, unique } = coverage;
  return (
    <div className="space-y-2 text-sm">
      <p>
        {coverage.successfulPages} captured pages · {coverage.parsedBeforeDedup}{" "}
        parsed ads · {unique.rows} rows in this review · {unique.mapped} mapped
        · {unique.priced} priced · {unique.length} lengths · {unique.horsepower}{" "}
        power ratings
      </p>
      {coverage.warnings.map((w) => (
        <p key={w} className="error-text">
          {w}
        </p>
      ))}
      {cards.total > 0 && (
        <>
          <p>
            {cards.total} cards · {cards.accepted} accepted ·{" "}
            {Object.entries(cards.rejected)
              .map(([k, v]) => v + " " + k)
              .join(" · ")}
          </p>
          <details>
            <summary>
              Unverified Craigslist leads ({cards.queue.length})
            </summary>
            <p>
              Only the title, link, asking price and locality on each card are
              shown. Confirm details before using manual import. These leads
              stay outside inventory and alerts.
            </p>
            <ol className="max-h-72 overflow-y-auto space-y-2">
              {cards.queue.map((c) => (
                <li className="break-words" key={c.url}>
                  {c.url &&
                  /^https:\/\/(?:[a-z0-9-]+\.)*craigslist\.org\//i.test(
                    c.url,
                  ) ? (
                    <a
                      className="underline"
                      href={c.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {c.title}
                    </a>
                  ) : (
                    c.title
                  )}
                  {" · "}
                  {c.price == null
                    ? "Price missing"
                    : "$" + c.price.toLocaleString("en-US")}{" "}
                  · {c.locality || "Location missing"} · {c.outcome}
                  {c.observedAt &&
                    " · " + new Date(c.observedAt).toLocaleDateString()}
                </li>
              ))}
            </ol>
          </details>
        </>
      )}
      <details>
        <summary>Page coverage by region and requested length</summary>
        <ul className="max-h-72 overflow-y-auto">
          {coverage.pages.map((page) => (
            <li key={page.url} className="break-all">
              {page.url} · {page.rows} ads ·{" "}
              {page.states.join(", ") || "State unknown"} · {page.outsideState}{" "}
              outside requested state · {page.overRequestedLength} over
              requested length
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}

export function SourceMaintenance({
  connection,
  onRefresh,
}: {
  connection: Connection | null;
  onRefresh: () => Promise<void>;
}) {
  const [report, setReport] = useState<CoverageReport>(null);
  const [sourceId, setSourceId] = useState(""),
    [url, setUrl] = useState(""),
    [at, setAt] = useState(""),
    [html, setHtml] = useState(""),
    [review, setReview] = useState<Review | null>(null),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  if (!connection) return null;
  async function run(apply = false) {
    if (!connection) return;
    setBusy(true);
    setMessage("");
    try {
      if (apply && review) {
        const result = await api<{ applied: string[] }>(
          connection,
          "/admin/source-tools/apply",
          { reviewHash: review.reviewHash },
        );
        setMessage(
          `Applied ${result.applied.length} reviewed records. A verified backup and apply report were saved.`,
        );
        setReview(null);
        await onRefresh();
      } else
        setReview(
          await api<Review>(connection, "/admin/source-tools/preview", {
            sourceId,
            url,
            observedAt: new Date(at).toISOString(),
            html,
          }),
        );
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="settings-card space-y-3">
      <h2 className="font-semibold">Parser maintenance</h2>
      <p className="text-sm muted">
        Load a locally captured page to preview parser results and field
        changes. Nothing is changed until you review and apply the exact
        preview. Existing ads absent from the page are preserved.
      </p>
      <p className="text-sm muted">
        To enable a new source, save its configuration disabled and preview a
        permitted capture from a configured inventory URL. After a successful
        preview, enable the same configuration within 24 hours. Applying the
        preview is optional.
      </p>
      <div className="grid gap-3 md:grid-cols-3">
        <label className="grid gap-1 text-sm">
          Configured source ID
          <input
            className="input w-full mt-1"
            value={sourceId}
            onChange={(e) => {
              setSourceId(e.target.value);
              setReport(null);
              setReview(null);
            }}
            placeholder="craigslist"
            disabled={busy}
          />
        </label>
        <label className="grid gap-1 text-sm">
          Original page URL
          <input
            className="input w-full mt-1"
            value={url}
            onChange={(e) => {
              setUrl(e.target.value);
              setReview(null);
            }}
            placeholder="https://dealer.example/inventory"
          />
        </label>
        <label className="grid gap-1 text-sm">
          Observed at
          <input
            className="input w-full mt-1"
            type="datetime-local"
            value={at}
            onChange={(e) => {
              setAt(e.target.value);
              setReview(null);
            }}
          />
        </label>
      </div>
      <button
        className="button"
        disabled={busy || (!!sourceId && !/^[a-z0-9-]{1,80}$/.test(sourceId))}
        onClick={async () => {
          setBusy(true);
          setReport(null);
          setMessage("");
          try {
            setReport(
              await api<CoverageReport>(
                connection,
                "/admin/source-tools/coverage/" + (sourceId || "craigslist"),
              ),
            );
          } catch (e) {
            setMessage((e as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        View latest {sourceId || "craigslist"} coverage and review queue
      </button>
      {report && (
        <>
          <p>
            Collection quality {report.status} ·{" "}
            {new Date(report.generatedAt).toLocaleString()}
          </p>
          <CoverageDetails coverage={report.coverage} />
        </>
      )}
      <input
        aria-label="Captured source HTML"
        type="file"
        accept=".html,.htm,text/html"
        onChange={async (e) => {
          setReview(null);
          const f = e.target.files?.[0];
          if (!f) return;
          if (f.size > 10 * 1024 * 1024) {
            setMessage("Capture exceeds 10 MiB");
            return;
          }
          setHtml(await f.text());
        }}
      />
      <button
        className="button"
        disabled={busy || !html || !sourceId || !url || !at}
        onClick={() => void run()}
      >
        Preview parser and differences
      </button>
      {review && (
        <div className="space-y-2">
          <p>
            {review.quality.counts.parsed} parsed ads ·{" "}
            {review.quality.changes.length} differences ·{" "}
            {review.applyAllowed
              ? "Quality checks passed"
              : "Quality checks failed"}
          </p>
          <CoverageDetails coverage={review.coverage} />
          <p>
            {review.impact.newAds} new ad IDs ·{" "}
            {review.impact.duplicateCandidates} possible duplicates ·{" "}
            {review.impact.newInScope} new nearby picks ·{" "}
            {review.impact.netNewInScope} after screening for overlaps
          </p>
          <p className="muted text-sm">
            Nearby picks use the factory Lake Holiday search. Overlap checks
            compare HIN, title and make/model/year. No automatic merge is made
            in this preview.
          </p>
          {!!review.impact.examples.length && (
            <details>
              <summary>Possible duplicates (first 25)</summary>
              <ul>
                {review.impact.examples.map((x) => (
                  <li key={x.id} className="break-all">
                    {x.id} ↔ {x.possibleMatch} · {x.basis}
                  </li>
                ))}
              </ul>
            </details>
          )}
          {review.quality.issues.map((issue) => (
            <p className="text-sm text-red-700" key={issue}>
              {issue}
            </p>
          ))}
          <details>
            <summary>Review field changes</summary>
            <pre className="max-h-72 overflow-auto whitespace-pre-wrap text-xs">
              {JSON.stringify(review.quality.changes, null, 2)}
            </pre>
          </details>
          <p className="grid gap-1 text-sm">{review.message}</p>
          <button
            className="button"
            disabled={busy || !review.applyAllowed}
            onClick={() => void run(true)}
          >
            Apply this reviewed preview
          </button>
        </div>
      )}
      {message && (
        <p role="status" className="grid gap-1 text-sm">
          {message}
        </p>
      )}
    </section>
  );
}
