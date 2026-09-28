import { describe, it, expect } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("Dead Code and Unused Dependencies Cleanup (DUP-13, PERF-BUNDLE-04)", () => {
  it("PageHeader.astro is removed", () => {
    const file = resolve(process.cwd(), "src/components/shared/PageHeader.astro");
    expect(existsSync(file)).toBe(false);
  });

  it("Skeleton.astro is removed", () => {
    const file = resolve(process.cwd(), "src/components/features/ux/Skeleton.astro");
    expect(existsSync(file)).toBe(false);
  });

  it("package.json does not contain orphan font dependencies", () => {
    const pkgFile = resolve(process.cwd(), "package.json");
    const pkg = JSON.parse(readFileSync(pkgFile, "utf-8"));
    expect(pkg.dependencies["@fontsource-variable/roboto-mono"]).toBeUndefined();
    expect(pkg.dependencies["@fontsource/poppins"]).toBeUndefined();
  });
});
