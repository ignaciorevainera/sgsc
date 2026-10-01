import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

describe("SvgSprites & SvgIcon Optimization (PERF-ASSET-01)", () => {
  const spritesPath = path.resolve(
    process.cwd(),
    "src/components/ui/SvgSprites.astro"
  );
  const iconPath = path.resolve(
    process.cwd(),
    "src/components/ui/SvgIcon.astro"
  );
  const mainLayoutPath = path.resolve(
    process.cwd(),
    "src/layouts/Main.astro"
  );
  const matchCardPath = path.resolve(
    process.cwd(),
    "src/components/MatchCard.astro"
  );

  it("SvgSprites.astro exists and defines required symbols with viewBox", () => {
    expect(fs.existsSync(spritesPath)).toBe(true);
    const content = fs.readFileSync(spritesPath, "utf-8");

    const requiredSymbols = [
      "icon-calendar-today",
      "icon-location-on",
      "icon-wb-sunny",
      "icon-dark-mode",
      "icon-play-circle",
    ];

    for (const sym of requiredSymbols) {
      expect(content).toContain(`id="${sym}"`);
    }

    expect(content).toContain('viewBox="0 0 24 24"');
    expect(content).toContain('class="hidden"');
  });

  it("SvgIcon.astro exists and references symbol IDs with <use>", () => {
    expect(fs.existsSync(iconPath)).toBe(true);
    const content = fs.readFileSync(iconPath, "utf-8");

    expect(content).toContain("<use");
    expect(content).toContain("href={`#icon-${name}`}");
  });

  it("Main.astro mounts SvgSprites immediately after <body>", () => {
    const content = fs.readFileSync(mainLayoutPath, "utf-8");
    expect(content).toContain("import SvgSprites from");
    expect(content).toContain("<SvgSprites />");
  });

  it("MatchCard.astro uses SvgIcon instead of astro-icon for repeated icons", () => {
    const content = fs.readFileSync(matchCardPath, "utf-8");
    expect(content).toContain("import SvgIcon from");
    expect(content).toMatch(/<SvgIcon[^>]*name="calendar-today"/);
    expect(content).toMatch(/<SvgIcon[^>]*name="location-on"/);
    expect(content).toMatch(/<SvgIcon[^>]*name="wb-sunny"/);
    expect(content).toMatch(/<SvgIcon[^>]*name="dark-mode"/);
    expect(content).toMatch(/<SvgIcon[^>]*name="play-circle"/);
    expect(content).not.toContain('name="material-symbols:calendar-today"');
    expect(content).not.toContain('name="material-symbols:location-on"');
    expect(content).not.toContain('name="material-symbols:wb-sunny"');
    expect(content).not.toContain('name="material-symbols:dark-mode"');
    expect(content).not.toContain('name="material-symbols:play-circle"');
  });
});
