import { describe, it, expect } from "vitest";
import * as fs from "node:fs";
import * as path from "node:path";

describe("Admin forms loading states (#15)", () => {
  it("create match handles loading state on confirm button", () => {
    const content = fs.readFileSync(path.resolve(process.cwd(), "src/pages/admin/matches/create.astro"), "utf-8");
    expect(content).toContain("loading-spinner");
    expect(content).toContain("astro:page-load");
  });

  it("edit match handles loading state on form submit", () => {
    const content = fs.readFileSync(path.resolve(process.cwd(), "src/pages/admin/matches/edit/[id].astro"), "utf-8");
    expect(content).toContain("loading-spinner");
    expect(content).toContain("astro:page-load");
  });

  it("create player handles loading state on form submit", () => {
    const content = fs.readFileSync(path.resolve(process.cwd(), "src/pages/admin/players/create.astro"), "utf-8");
    expect(content).toContain("loading-spinner");
    expect(content).toContain("astro:page-load");
  });

  it("edit player handles loading state on form submit", () => {
    const content = fs.readFileSync(path.resolve(process.cwd(), "src/pages/admin/players/edit/[id].astro"), "utf-8");
    expect(content).toContain("loading-spinner");
    expect(content).toContain("astro:page-load");
  });
});
