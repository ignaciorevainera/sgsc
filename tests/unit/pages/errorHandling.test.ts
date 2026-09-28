import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("Error Handling and Empty States (UX-06)", () => {
  it("awards.astro handles error and renders ErrorRetry and EmptyState", () => {
    const file = resolve(process.cwd(), "src/pages/awards.astro");
    const content = readFileSync(file, "utf-8");
    expect(content).toMatch(/ErrorRetry/);
    expect(content).toMatch(/EmptyState/);
  });

  it("admin players index handles database error with ErrorRetry", () => {
    const file = resolve(process.cwd(), "src/pages/admin/players/index.astro");
    const content = readFileSync(file, "utf-8");
    expect(content).toMatch(/const \{ data: players, error \} = await supabase/);
    expect(content).toMatch(/ErrorRetry/);
  });

  it("admin matches index handles database error with ErrorRetry", () => {
    const file = resolve(process.cwd(), "src/pages/admin/matches/index.astro");
    const content = readFileSync(file, "utf-8");
    expect(content).toMatch(/const \{ data: matches, error \} = await supabase/);
    expect(content).toMatch(/ErrorRetry/);
  });

  it("teams-builder does not use native window.alert", () => {
    const file = resolve(process.cwd(), "src/pages/teams-builder.astro");
    const content = readFileSync(file, "utf-8");
    expect(content).not.toMatch(/\balert\(/);
  });
});
