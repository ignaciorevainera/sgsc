import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

describe("Unified StatCard (DUP-03)", () => {
  it("implements the unified StatCard component in src/components/ui/StatCard.astro", () => {
    const file = path.resolve(process.cwd(), "src/components/ui/StatCard.astro");
    expect(fs.existsSync(file)).toBe(true);

    const content = fs.readFileSync(file, "utf-8");
    expect(content).toContain("interface Props");
    expect(content).toContain("value: number | string");
    expect(content).toContain("label: string");
    expect(content).toContain("icon: string");
    expect(content).toContain("variant?:");
    expect(content).toContain("colorConfig");
  });

  it("delegates legacy admin and players StatCard to unified atom", () => {
    const adminStatCard = fs.readFileSync(
      path.resolve(process.cwd(), "src/components/admin/StatCard.astro"),
      "utf-8",
    );
    const playersStatCard = fs.readFileSync(
      path.resolve(process.cwd(), "src/components/players/StatCard.astro"),
      "utf-8",
    );

    expect(adminStatCard).toContain("@/components/ui/StatCard.astro");
    expect(playersStatCard).toContain("@/components/ui/StatCard.astro");
  });
});
