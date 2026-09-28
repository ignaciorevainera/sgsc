import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("Chart.js Modular Tree-Shaking (PERF-BUNDLE-01)", () => {
  it("players/[id].astro does not import chart.js/auto and registers modular components", () => {
    const file = resolve(process.cwd(), "src/pages/players/[id].astro");
    const content = readFileSync(file, "utf-8");
    expect(content).not.toMatch(/from\s+["']chart\.js\/auto["']/);
    expect(content).toMatch(/import\s*\{[^}]*Chart[^}]*\}\s*from\s*["']chart\.js["']/);
    expect(content).toMatch(/Chart\.register\(/);
    expect(content).toMatch(/BarController/);
    expect(content).toMatch(/LineController/);
  });

  it("ProgressionChart.astro does not import chart.js/auto and registers modular components", () => {
    const file = resolve(process.cwd(), "src/components/features/gamification/ProgressionChart.astro");
    const content = readFileSync(file, "utf-8");
    expect(content).not.toMatch(/from\s+["']chart\.js\/auto["']/);
    expect(content).toMatch(/import\s*\{[^}]*Chart[^}]*\}\s*from\s*["']chart\.js["']/);
    expect(content).toMatch(/Chart\.register\(/);
    expect(content).toMatch(/LineController/);
  });
});
