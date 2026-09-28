import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("Table and Form Indicators Accessibility (UX-08)", () => {
  it("TableWrapper has tabindex=0, role=region and aria-label", () => {
    const file = resolve(process.cwd(), "src/components/shared/TableWrapper.astro");
    const content = readFileSync(file, "utf-8");
    expect(content).toMatch(/tabindex="0"/);
    expect(content).toMatch(/role="region"/);
    expect(content).toMatch(/aria-label="[^"]+"/);
  });

  it("StandingsTable form indicators include descriptive title or aria-label", () => {
    const file = resolve(process.cwd(), "src/components/ranking/StandingsTable.astro");
    const content = readFileSync(file, "utf-8");
    expect(content).toMatch(/title=\{res === "W" \? "Victoria" : res === "L" \? "Derrota" : "Empate"\}/);
  });

  it("RivalryTimeline outcomes display text outcome and accessible title", () => {
    const file = resolve(process.cwd(), "src/components/features/stats/RivalryTimeline.astro");
    const content = readFileSync(file, "utf-8");
    expect(content).toMatch(/title=\{o === "A" \? "Victoria Jugador A" : o === "B" \? "Victoria Jugador B" : "Empate"\}/);
    expect(content).toMatch(/\{o\}/);
  });
});
