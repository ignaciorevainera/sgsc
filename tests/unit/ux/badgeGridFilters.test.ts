import { describe, it, expect } from "vitest";
import * as fs from "node:fs";
import * as path from "node:path";

describe("BadgeGrid filters and lifecycle (#8)", () => {
  it("includes all categories from PROGRESSIVE_BADGES in filter options", () => {
    const filePath = path.resolve(process.cwd(), "src/components/features/gamification/BadgeGrid.astro");
    const content = fs.readFileSync(filePath, "utf-8");

    expect(content).toContain('"ganador"');
    expect(content).toContain('"leyenda"');
    expect(content).toContain('"consistencia"');
    expect(content).toContain('"comeback"');
    expect(content).toContain('"field"');
    expect(content).toContain("astro:page-load");
  });
});
