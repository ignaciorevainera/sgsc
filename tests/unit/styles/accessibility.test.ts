import { describe, it, expect } from "vitest";
import * as fs from "node:fs";
import * as path from "node:path";

describe("accessibility.css (UX-01)", () => {
  it("uses valid DaisyUI 5 --color-primary token instead of legacy --p", () => {
    const cssPath = path.resolve(process.cwd(), "src/styles/accessibility.css");
    const css = fs.readFileSync(cssPath, "utf-8");

    expect(css).not.toContain("--p");
    expect(css).toContain("var(--color-primary)");
  });

  it("hides the closed mobile menu from keyboard focus and raises light-mode contrast", () => {
    const cssPath = path.resolve(process.cwd(), "src/styles/accessibility.css");
    const css = fs.readFileSync(cssPath, "utf-8");

    expect(css).toContain("#mobile-menu[inert]");
    expect(css).toContain("--color-success");
    expect(css).toContain("--color-warning");
    expect(css).toContain("text-base-content\\/60");
  });
});
