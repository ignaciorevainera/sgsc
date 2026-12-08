import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const accessibilityCss = fs.readFileSync(
  path.join(root, "src/styles/accessibility.css"),
  "utf8"
);
const globalCss = fs.readFileSync(
  path.join(root, "src/styles/global.css"),
  "utf8"
);

describe("Input focus styles (Issue #36)", () => {
  it("accessibility.css should not apply raw rectangular outline to bare input:focus-visible inside .input containers", () => {
    const bareInputFocusVisible = /(?:^|,|\s)input:focus-visible\s*[,{]/m;
    const excludesInputContainer =
      /input:not\(\.input\s+input\):focus-visible|\.input\s+input:focus-visible\s*\{[^}]*outline:\s*none/s;

    const hasBareSelector = bareInputFocusVisible.test(accessibilityCss);
    const hasExclusion = excludesInputContainer.test(accessibilityCss);

    expect(hasBareSelector && !hasExclusion).toBe(false);
  });

  it("global.css should suppress outline on inner inputs inside .input and style :focus-within with primary color", () => {
    expect(globalCss).toMatch(/\.input\s+input:focus-visible[\s\S]*outline:\s*none/);
    expect(globalCss).toMatch(
      /:is\(\.input,\s*\.select,\s*\.textarea\):focus-within[\s\S]*border-color:\s*var\(--color-primary\)/
    );
  });
});
