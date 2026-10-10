import { describe, it, expect } from "vitest";
import * as fs from "node:fs";
import * as path from "node:path";

describe("teams-builder controls layout (#7)", () => {
  it("controls card does not use aggressive sticky top-22 overlapping player grid", () => {
    const filePath = path.resolve(process.cwd(), "src/pages/teams-builder.astro");
    const content = fs.readFileSync(filePath, "utf-8");

    expect(content).not.toContain("sticky top-22 z-30");
  });
});
