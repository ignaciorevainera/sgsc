import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

describe("Typography Fallback Metrics for CLS (PERF-ASSET-02)", () => {
  it("declares Sora Fallback font face with layout shift override metrics", () => {
    const css = fs.readFileSync(
      path.resolve(process.cwd(), "src/styles/global.css"),
      "utf-8",
    );

    expect(css).toContain("font-family: 'Sora Fallback'");
    expect(css).toContain("size-adjust:");
    expect(css).toContain("ascent-override:");
    expect(css).toContain("descent-override:");
    expect(css).toContain("line-gap-override:");
  });

  it("includes Sora Fallback in the sans font family stack", () => {
    const css = fs.readFileSync(
      path.resolve(process.cwd(), "src/styles/global.css"),
      "utf-8",
    );

    expect(css).toMatch(/--font-sans:.*"Sora Fallback"/);
  });
});
