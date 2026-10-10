import { describe, it, expect } from "vitest";
import * as fs from "node:fs";
import * as path from "node:path";

describe("PlayerFutCard hover interaction (#12)", () => {
  it("places group class on root Tag instead of inner figure", () => {
    const filePath = path.resolve(process.cwd(), "src/components/players/PlayerFutCard.astro");
    const content = fs.readFileSync(filePath, "utf-8").replace(/\r\n/g, "\n");

    expect(content).toContain('class={`group hover-3d mx-auto ${widthClass}`}');
    expect(content).not.toContain('<figure\n    class="bg-base-100 border-base-200 group');
  });
});
