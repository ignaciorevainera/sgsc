import { describe, it, expect } from "vitest";
import * as fs from "node:fs";
import * as path from "node:path";

describe("Player profile header and charts (#10, #11)", () => {
  it("uses sr-only for redundant h1 alongside PlayerFutCard", () => {
    const filePath = path.resolve(process.cwd(), "src/pages/players/[id].astro");
    const content = fs.readFileSync(filePath, "utf-8");

    expect(content).toContain('<h1 class="sr-only">{player.nickname}</h1>');
    expect(content).not.toContain('<h1 class="text-3xl font-black tracking-tight text-base-content sm:text-4xl">{player.nickname}</h1>');
  });

  it("registers chart initialization on astro:page-load", () => {
    const filePath = path.resolve(process.cwd(), "src/pages/players/[id].astro");
    const content = fs.readFileSync(filePath, "utf-8");

    expect(content).toContain('document.addEventListener("astro:page-load", setupPlayerCharts)');
  });

  it("ProgressionChart registers on astro:page-load", () => {
    const filePath = path.resolve(process.cwd(), "src/components/features/gamification/ProgressionChart.astro");
    const content = fs.readFileSync(filePath, "utf-8");

    expect(content).toContain('document.addEventListener("astro:page-load"');
  });
});
