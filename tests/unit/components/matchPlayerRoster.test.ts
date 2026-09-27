import { describe, it, expect } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

describe("MatchPlayerRoster Component", () => {
  const componentPath = resolve(
    process.cwd(),
    "src/components/features/admin/MatchPlayerRoster.astro"
  );

  it("component file exists", () => {
    expect(existsSync(componentPath)).toBe(true);
  });

  it("contains accessible headers with sr-only spans", () => {
    const content = readFileSync(componentPath, "utf-8");
    expect(content).toMatch(/<span class="sr-only">No convocado<\/span>/);
    expect(content).toMatch(/<span class="sr-only">Equipo Claro<\/span>/);
    expect(content).toMatch(/<span class="sr-only">Equipo Oscuro<\/span>/);
  });

  it("maintains data attributes for client-side search and selection", () => {
    const content = readFileSync(componentPath, "utf-8");
    expect(content).toContain("data-player-row");
    expect(content).toContain("data-player-id");
    expect(content).toContain("data-nickname");
    expect(content).toContain("data-is-guest");
    expect(content).toContain("player-selector");
  });

  it("supports lightIds and darkIds props for edit mode", () => {
    const content = readFileSync(componentPath, "utf-8");
    expect(content).toMatch(/lightIds/);
    expect(content).toMatch(/darkIds/);
  });
});
