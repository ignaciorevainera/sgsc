import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("player profile performance and view consumption", () => {
  const fileContent = readFileSync(
    resolve(process.cwd(), "src/pages/players/[id].astro"),
    "utf-8"
  );

  it("consumes view_totals_yearly instead of scanning matches table with date range for season total", () => {
    expect(fileContent).toContain('from("view_totals_yearly")');
    expect(fileContent).not.toMatch(
      /from\("matches"\)[\s\S]*?select\("id",\s*\{\s*count:\s*"exact",\s*head:\s*true\s*\}\)[\s\S]*?gte\("date"/
    );
  });

  it("uses applyEdgeCache instead of hardcoded Cache-Control header", () => {
    expect(fileContent).toContain('applyEdgeCache(Astro)');
    expect(fileContent).not.toContain(
      'Astro.response.headers.set("Cache-Control", "public, max-age=60, s-maxage=300")'
    );
  });
});
