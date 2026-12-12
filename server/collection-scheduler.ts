import type { SourceConfig } from "./adapters/types";

/** Keep SQLite mutations in one queue, including lease renewals. A rejected
 * transaction does not poison the queue. Callers check ownership at write time. */
export function serialWriter() {
  let previous = Promise.resolve();
  return function write<T>(work: () => Promise<T>): Promise<T> {
    const result = previous.then(work);
    previous = result.then(
      () => undefined,
      () => undefined,
    );
    return result;
  };
}

/** Reserve every origin used by a source until it finishes. Pagination,
 * detail and rendered requests are restricted to the inventory origin.
 * Never release the parent lease until all running jobs have settled. */
export async function scheduleSources(
  sources: SourceConfig[],
  work: (source: SourceConfig, index: number) => Promise<void>,
  stop: AbortController,
) {
  const waiting = sources.map((source, index) => ({
    source,
    index,
    origins: new Set(source.urls.map((url) => new URL(url).origin)),
  }));
  const held = new Set<string>();
  const active = new Set<Promise<void>>();
  while (active.size || waiting.length) {
    while (!stop.signal.aborted && active.size < 2) {
      const next = waiting.findIndex(({ origins }) =>
        [...origins].every((origin) => !held.has(origin)),
      );
      if (next < 0) break;
      const [{ source, index, origins }] = waiting.splice(next, 1);
      origins.forEach((origin) => held.add(origin));
      const job = Promise.resolve()
        .then(() => {
          stop.signal.throwIfAborted();
          return work(source, index);
        })
        .catch((error) => stop.abort(error))
        .finally(() => {
          origins.forEach((origin) => held.delete(origin));
          active.delete(job);
        });
      active.add(job);
    }
    if (!active.size) break;
    await Promise.race(active);
  }
  stop.signal.throwIfAborted();
}
