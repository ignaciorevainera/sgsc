import { describe, it, expect } from "vitest";
import * as fs from "node:fs";
import * as path from "node:path";

describe("Match Roster A11y (UX-03)", () => {
  it("create.astro renders MatchPlayerRoster and roster has accessible attributes", () => {
    const createPath = path.resolve(process.cwd(), "src/pages/admin/matches/create.astro");
    const createContent = fs.readFileSync(createPath, "utf-8");
    expect(createContent).toContain("MatchPlayerRoster");

    const componentPath = path.resolve(
      process.cwd(),
      "src/components/features/admin/MatchPlayerRoster.astro"
    );
    const content = fs.readFileSync(componentPath, "utf-8");
    expect(content).toContain("Equipo Claro");
    expect(content).toContain("Equipo Oscuro");
    expect(content).toMatch(/aria-label=\{`\$\{player\.nickname\}:\s*no convocado`\}/);
    expect(content).toMatch(/aria-label=\{`\$\{player\.nickname\}:\s*convocar al Equipo Claro`\}/);
    expect(content).toMatch(/aria-label=\{`\$\{player\.nickname\}:\s*convocar al Equipo Oscuro`\}/);
  });

  it("edit/[id].astro renders MatchPlayerRoster", () => {
    const editPath = path.resolve(process.cwd(), "src/pages/admin/matches/edit/[id].astro");
    const editContent = fs.readFileSync(editPath, "utf-8");
    expect(editContent).toContain("MatchPlayerRoster");
  });
});
