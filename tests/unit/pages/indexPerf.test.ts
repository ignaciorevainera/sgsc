import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("index page query performance", () => {
  const indexContent = readFileSync(
    resolve(process.cwd(), "src/pages/index.astro"),
    "utf-8"
  );

  it("removes redundant matches count exact query", () => {
    expect(indexContent).not.toMatch(
      /supabase\.from\("matches"\)\.select\("id",\s*\{\s*count:\s*"exact",\s*head:\s*true\s*\}\)/
    );
  });

  it("derives connection error from actual data queries", () => {
    expect(indexContent).toMatch(/lastMatchError\s*\|\|\s*topPlayersError/);
  });
});
