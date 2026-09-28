import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { PROGRESSIVE_BADGES, SPECIAL_BADGES } from "@/lib/gamification/badges";
import { TIER_STYLES, TIER_ORDER } from "@/lib/gamification/types";

describe("Badges Catalog Single Source of Truth (DUP-05)", () => {
  it("badges.astro imports badges definitions from @/lib/gamification", () => {
    const file = resolve(process.cwd(), "src/pages/badges.astro");
    const content = readFileSync(file, "utf-8");
    expect(content).toMatch(/import\s*\{[^}]*PROGRESSIVE_BADGES[^}]*\}\s*from\s*["']@\/lib\/gamification\/badges["']/);
    expect(content).toMatch(/import\s*\{[^}]*TIER_STYLES[^}]*\}\s*from\s*["']@\/lib\/gamification\/types["']/);
    expect(content).not.toMatch(/const tierStyles: Record<TierKey/);
    expect(content).not.toMatch(/const progressiveBadges: BadgeCategory\[\] =/);
  });

  it("all progressive badges have name, icon, description, metric and tiers defined", () => {
    expect(PROGRESSIVE_BADGES.length).toBeGreaterThan(0);
    for (const b of PROGRESSIVE_BADGES) {
      expect(b.name).toBeTruthy();
      expect(b.icon).toBeTruthy();
      expect(b.description).toBeTruthy();
      expect(b.metric).toBeTruthy();
      expect(b.tiers.length).toBeGreaterThan(0);
    }
  });

  it("special badges have required metadata for rendering (name, icon, description, howToGet, style)", () => {
    expect(SPECIAL_BADGES.length).toBeGreaterThan(0);
    for (const b of SPECIAL_BADGES) {
      expect(b.name).toBeTruthy();
      expect(b.icon).toBeTruthy();
      expect(b.description).toBeTruthy();
      expect(b.howToGet).toBeTruthy();
      expect(b.style).toBeTruthy();
    }
  });
});
