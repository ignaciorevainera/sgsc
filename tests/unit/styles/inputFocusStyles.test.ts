import { describe, it, expect } from "vitest";
import * as fs from "node:fs";
import * as path from "node:path";

describe("Input focus outline refinement (#13)", () => {
  it("global.css overrides DaisyUI 5 input focus outline to remove harsh outline-offset", () => {
    const cssPath = path.resolve(process.cwd(), "src/styles/global.css");
    const css = fs.readFileSync(cssPath, "utf-8");

    expect(css).toMatch(/:is\(\.input,\s*\.select,\s*\.textarea\):focus/);
    expect(css).toContain("outline: none;");
  });
});
