import { describe, it, expect } from "vitest";
import * as fs from "node:fs";
import * as path from "node:path";

describe("sr-only focus-visible ring styles (UX-02)", () => {
  it("create.astro result selector labels contain has-[:focus-visible] rings", () => {
    const filePath = path.resolve(process.cwd(), "src/pages/admin/matches/create.astro");
    const content = fs.readFileSync(filePath, "utf-8");

    expect(content).toContain("has-[:focus-visible]:ring-2");
    expect(content).toContain("has-[:focus-visible]:ring-primary");
  });

  it("BadgeGrid.astro filter labels contain has-[:focus-visible] rings", () => {
    const filePath = path.resolve(process.cwd(), "src/components/features/gamification/BadgeGrid.astro");
    const content = fs.readFileSync(filePath, "utf-8");

    expect(content).toContain("has-[:focus-visible]:ring-2");
    expect(content).toContain("has-[:focus-visible]:ring-primary");
  });
});
