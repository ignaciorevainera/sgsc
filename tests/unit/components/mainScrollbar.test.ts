import { describe, it, expect } from "vitest";
import * as fs from "node:fs";
import * as path from "node:path";

describe("Main layout scrollbar suppression (#6, #17)", () => {
  it("main-content element suppresses visual scrollbar with utility classes", () => {
    const layoutPath = path.resolve(process.cwd(), "src/layouts/Main.astro");
    const content = fs.readFileSync(layoutPath, "utf-8");

    expect(content).toContain("[scrollbar-width:none]");
    expect(content).toContain("[&::-webkit-scrollbar]:hidden");
  });
});
