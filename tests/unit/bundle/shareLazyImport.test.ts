import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("Lazy Dynamic Import for html-to-image (PERF-BUNDLE-02)", () => {
  it("ShareButtons.astro does not statically import html-to-image at top level", () => {
    const file = resolve(process.cwd(), "src/components/features/ux/ShareButtons.astro");
    const content = readFileSync(file, "utf-8");
    expect(content).not.toMatch(/import\s*\{[^}]*toBlob[^}]*\}\s*from\s*["']html-to-image["']/);
    expect(content).toMatch(/import\(["']html-to-image["']\)/);
  });
});
