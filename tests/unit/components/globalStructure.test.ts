import { describe, it, expect } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("Global Components Structure Compliance (DUP-07)", () => {
  it("Header and Footer exist in src/components/global/", () => {
    expect(existsSync(resolve(process.cwd(), "src/components/global/Header.astro"))).toBe(true);
    expect(existsSync(resolve(process.cwd(), "src/components/global/Footer.astro"))).toBe(true);
  });

  it("Header and Footer are removed from src/components/shared/", () => {
    expect(existsSync(resolve(process.cwd(), "src/components/shared/Header.astro"))).toBe(false);
    expect(existsSync(resolve(process.cwd(), "src/components/shared/Footer.astro"))).toBe(false);
  });

  it("Main.astro imports Header and Footer from @/components/global/", () => {
    const mainFile = resolve(process.cwd(), "src/layouts/Main.astro");
    const content = readFileSync(mainFile, "utf-8");
    expect(content).toMatch(/import\s+Header\s+from\s+["']@\/components\/global\/Header\.astro["']/);
    expect(content).toMatch(/import\s+Footer\s+from\s+["']@\/components\/global\/Footer\.astro["']/);
    expect(content).not.toMatch(/@\/components\/shared\/Header\.astro/);
    expect(content).not.toMatch(/@\/components\/shared\/Footer\.astro/);
  });
});
