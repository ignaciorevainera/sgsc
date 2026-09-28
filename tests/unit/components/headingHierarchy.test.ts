import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("Heading Hierarchy and Visibility (WCAG 1.3.1)", () => {
  it("matches.astro renders season year as h2", () => {
    const file = resolve(process.cwd(), "src/pages/matches.astro");
    const content = readFileSync(file, "utf-8");
    expect(content).toMatch(/<h2[^>]*>\s*\{year\}\s*<\/h2>/);
  });

  it("players/[id].astro renders a visible h1", () => {
    const file = resolve(process.cwd(), "src/pages/players/[id].astro");
    const content = readFileSync(file, "utf-8");
    expect(content).not.toMatch(/<h1 class="sr-only">\{player\.nickname\}<\/h1>/);
    expect(content).toMatch(/<h1[^>]*>\{player\.nickname\}<\/h1>/);
  });

  it("hall-of-fame.astro renders award category as h2 and winner as h3", () => {
    const file = resolve(process.cwd(), "src/pages/hall-of-fame.astro");
    const content = readFileSync(file, "utf-8");
    expect(content).toMatch(/<h2[^>]*>\{cat\.title\}<\/h2>/);
    expect(content).toMatch(/<h3[^>]*>\{leader\.nickname\}<\/h3>/);
    expect(content).toMatch(/<h2[^>]*>Mejor Dupla<\/h2>/);
  });
});
