import { describe, it, expect } from "vitest";
import * as fs from "node:fs";
import * as path from "node:path";

describe("Admin match creation preview (#14)", () => {
  it("does not reference undefined resultVal and hooks to astro:page-load", () => {
    const filePath = path.resolve(process.cwd(), "src/pages/admin/matches/create.astro");
    const content = fs.readFileSync(filePath, "utf-8");

    expect(content).not.toContain("result: resultVal");
    expect(content).toContain("result: resultInput.value");
    expect(content).toContain('document.addEventListener("astro:page-load", setupMatchCreate)');
  });
});
