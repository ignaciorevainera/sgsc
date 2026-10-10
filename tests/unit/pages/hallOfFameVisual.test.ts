import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("Hall of Fame Visual Improvements", () => {
  it("removes crown and handshake emojis and has top margin on leader nickname", () => {
    const file = resolve(process.cwd(), "src/pages/hall-of-fame.astro");
    const content = readFileSync(file, "utf-8");

    expect(content).not.toContain("👑");
    expect(content).not.toContain("🤝");
    expect(content).toContain('<h3 class="text-base-content/80 mt-2 text-lg font-bold">{leader.nickname}</h3>');
  });
});
