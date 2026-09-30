import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("matches page performance", () => {
  const matchesContent = readFileSync(
    resolve(process.cwd(), "src/pages/matches.astro"),
    "utf-8"
  );

  it("consumes view_totals_yearly to get distinct filter years instead of scanning all matches dates", () => {
    expect(matchesContent).toContain('from("view_totals_yearly")');
    expect(matchesContent).not.toMatch(
      /supabase\.from\("matches"\)\.select\("date"\)\.order\("date"/
    );
  });
});
