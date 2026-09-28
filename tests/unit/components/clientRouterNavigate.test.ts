import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("ClientRouter Smooth Navigation (UX-07)", () => {
  const pages = [
    "src/pages/ranking.astro",
    "src/pages/matches.astro",
    "src/pages/fields.astro",
    "src/pages/players/index.astro",
  ];

  for (const pagePath of pages) {
    it(`${pagePath} imports navigate from astro:transitions/client and does not assign window.location.href in filters`, () => {
      const file = resolve(process.cwd(), pagePath);
      const content = readFileSync(file, "utf-8");
      expect(content).toMatch(/import \{ navigate \} from ["']astro:transitions\/client["']/);
      expect(content).not.toMatch(/window\.location\.href\s*=\s*url\.toString\(\)/);
      expect(content).toMatch(/navigate\(/);
    });
  }
});
