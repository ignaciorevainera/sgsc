import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("ranking page performance", () => {
  const rankingContent = readFileSync(
    resolve(process.cwd(), "src/pages/ranking.astro"),
    "utf-8"
  );

  it("consumes view_totals_yearly for available seasons list", () => {
    expect(rankingContent).toContain('from("view_totals_yearly")');
  });

  it("eliminates speculative fallback query (fallbackPlayers)", () => {
    expect(rankingContent).not.toContain("fallbackPlayers");
  });

  it("uses applyEdgeCache for CDN control", () => {
    expect(rankingContent).toContain("applyEdgeCache(Astro)");
  });
});
