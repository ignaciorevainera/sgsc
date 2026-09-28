import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("Touch Targets Accessibility (WCAG 2.5.5 / 2.5.8)", () => {
  it("teams-builder guest buttons have minimum 44x44px touch targets", () => {
    const file = resolve(process.cwd(), "src/pages/teams-builder.astro");
    const content = readFileSync(file, "utf-8");
    expect(content).toMatch(/id="guest-minus"[^>]*min-h-11 min-w-11/);
    expect(content).toMatch(/id="guest-plus"[^>]*min-h-11 min-w-11/);
  });

  it("admin players edit action has minimum 44x44px touch target", () => {
    const file = resolve(process.cwd(), "src/pages/admin/players/index.astro");
    const content = readFileSync(file, "utf-8");
    expect(content).toMatch(/href=\{`\/admin\/players\/edit\/\$\{player\.id\}`\}[^>]*min-h-11 min-w-11/);
  });

  it("match player roster radio containers provide minimum 44x44px touch targets", () => {
    const file = resolve(process.cwd(), "src/components/features/admin/MatchPlayerRoster.astro");
    const content = readFileSync(file, "utf-8");
    expect(content).toMatch(/min-h-11 min-w-11/);
  });
});
