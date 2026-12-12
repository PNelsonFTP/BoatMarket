import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
const stubs = vi.hoisted(() => ({ request: vi.fn(), delay: vi.fn() }));
vi.mock("../server/network", () => ({
  requestPublic: stubs.request,
  publicUrl: vi.fn(),
}));
vi.mock("node:timers/promises", async (original) => ({
  ...(await original<typeof import("node:timers/promises")>()),
  setTimeout: stubs.delay,
}));
import { politeFetch } from "../server/collector";
let dir: string;
beforeEach(async () => {
  vi.clearAllMocks();
  dir = await mkdtemp(join(tmpdir(), "boatscout-pacing-"));
  vi.stubEnv("COLLECTION_CACHE_DIR", join(dir, "cache"));
  vi.stubEnv("EVIDENCE_ARCHIVE_DIR", join(dir, "evidence"));
});
afterEach(async () => {
  vi.unstubAllEnvs();
  await rm(dir, { recursive: true, force: true });
});
it("checks every URL against the per-pass robots policy, paces origin requests, and fails closed on renewal", async () => {
  const robots = new Map(),
    base = "https://pacing.example";
  let checks = 0;
  stubs.request.mockImplementation(async (url: string) => {
    if (url.endsWith("robots.txt")) {
      checks++;
      if (checks > 1) return { status: 503, headers: {}, body: "" };
      return {
        status: 200,
        headers: {},
        body: "User-agent: *\nCrawl-delay: 7\nDisallow: /private",
      };
    }
    return { status: 200, body: "page", headers: {} };
  });
  const waits: string[] = [];
  const options = {
    robots,
    onWait: async (reason: string) => {
      if (reason) waits.push(reason);
    },
  };
  await politeFetch(base + "/a", options);
  await politeFetch(base + "/b", options);
  await expect(politeFetch(base + "/private", options)).rejects.toThrow(
    "disallowed",
  );
  expect(waits.filter((s) => s.includes("crawl delay"))).toHaveLength(2);
  expect(waits).toContain("Polite per-origin request spacing");
  expect(stubs.request.mock.calls.map(([url]) => url)).toEqual([
    base + "/robots.txt",
    base + "/a",
    base + "/b",
  ]);
  robots.get(base).expiresAt = 0;
  await expect(politeFetch(base + "/c", options)).rejects.toThrow("503");
  expect(robots.size).toBe(0);
  expect(stubs.request.mock.calls.at(-1)?.[0]).toBe(base + "/robots.txt");
});
