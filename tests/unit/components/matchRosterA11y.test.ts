import { describe, it, expect } from "vitest";
import * as fs from "node:fs";
import * as path from "node:path";

describe("Match Roster A11y (UX-03)", () => {
  it("create.astro has descriptive sr-only headers and aria-label on roster radios", () => {
    const filePath = path.resolve(process.cwd(), "src/pages/admin/matches/create.astro");
    const content = fs.readFileSync(filePath, "utf-8");

    expect(content).toContain("Equipo Claro");
    expect(content).toContain("Equipo Oscuro");
    expect(content).toMatch(/aria-label=\{`\$\{player\.nickname\}:\s*no convocado`\}/);
    expect(content).toMatch(/aria-label=\{`\$\{player\.nickname\}:\s*convocar al Equipo Claro`\}/);
    expect(content).toMatch(/aria-label=\{`\$\{player\.nickname\}:\s*convocar al Equipo Oscuro`\}/);
  });

  it("edit/[id].astro has descriptive sr-only headers and aria-label on roster radios", () => {
    const filePath = path.resolve(process.cwd(), "src/pages/admin/matches/edit/[id].astro");
    const content = fs.readFileSync(filePath, "utf-8");

    expect(content).toContain("Equipo Claro");
    expect(content).toContain("Equipo Oscuro");
    expect(content).toMatch(/aria-label=\{`\$\{p\.nickname\}:\s*no convocado`\}/);
    expect(content).toMatch(/aria-label=\{`\$\{p\.nickname\}:\s*convocar al Equipo Claro`\}/);
    expect(content).toMatch(/aria-label=\{`\$\{p\.nickname\}:\s*convocar al Equipo Oscuro`\}/);
  });
});
