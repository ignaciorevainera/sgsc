import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

describe("Teams Builder Script Bundling (PERF-BUNDLE-03)", () => {
  it("extracts client logic to modular TypeScript file src/lib/ux/teamsBuilderClient.ts", () => {
    const file = path.resolve(process.cwd(), "src/lib/ux/teamsBuilderClient.ts");
    expect(fs.existsSync(file)).toBe(true);

    const content = fs.readFileSync(file, "utf-8");
    expect(content).toContain("export function initTeamsBuilder");
    expect(content).toContain("balanceTeams");
  });

  it("eliminates is:inline 330-line script from src/pages/teams-builder.astro", () => {
    const astroContent = fs.readFileSync(
      path.resolve(process.cwd(), "src/pages/teams-builder.astro"),
      "utf-8",
    );

    expect(astroContent).not.toContain("<script is:inline define:vars={{ playersData }}>");
    expect(astroContent).toContain('id="players-data"');
    expect(astroContent).toContain('type="application/json"');
    expect(astroContent).toContain("initTeamsBuilder");
  });
});
