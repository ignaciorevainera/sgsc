import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("Dark Mode Semantic Tokens and Contrast (UX-09)", () => {
  it("teams.astro does not use hardcoded bg-white or text-slate-700 in Claros card", () => {
    const file = resolve(process.cwd(), "src/pages/teams.astro");
    const content = readFileSync(file, "utf-8");
    expect(content).not.toMatch(/border-slate-200 bg-slate-50/);
    expect(content).not.toMatch(/text-slate-700 uppercase italic/);
    expect(content).not.toMatch(/border-slate-100 bg-white/);
  });

  it("admin players index uses semantic tokens for preferred foot", () => {
    const file = resolve(process.cwd(), "src/pages/admin/players/index.astro");
    const content = readFileSync(file, "utf-8");
    expect(content).not.toMatch(/text-blue-500/);
    expect(content).not.toMatch(/text-green-500/);
    expect(content).not.toMatch(/text-purple-500/);
    expect(content).toMatch(/text-info/);
    expect(content).toMatch(/text-success/);
    expect(content).toMatch(/text-secondary/);
  });

  it("admin matches index dark outcome icon has visible contrast", () => {
    const file = resolve(process.cwd(), "src/pages/admin/matches/index.astro");
    const content = readFileSync(file, "utf-8");
    expect(content).not.toMatch(/class="text-slate-700"/);
  });
});
