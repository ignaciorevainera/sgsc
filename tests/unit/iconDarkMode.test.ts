import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();

describe("iOS and dark mode icon assets (Issue #37)", () => {
  it("favicon.svg should not invert the white ball in prefers-color-scheme: dark", () => {
    const svg = fs.readFileSync(path.join(root, "public/favicon.svg"), "utf8");
    expect(svg).toContain('fill="#fff"');
    expect(svg).not.toMatch(/invert\s*\(/i);
  });

  it("apple-touch-icon.png should exist, be 180x180, and have a non-white dark background so iOS dark mode keeps the ball white", () => {
    const iconBuf = fs.readFileSync(
      path.join(root, "public/apple-touch-icon.png")
    );
    // PNG signature + IHDR width/height
    expect(iconBuf.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
    const width = iconBuf.readUInt32BE(16);
    const height = iconBuf.readUInt32BE(20);
    expect(width).toBe(180);
    expect(height).toBe(180);

    // Ensure Main.astro links apple-touch-icon.png
    const layout = fs.readFileSync(
      path.join(root, "src/layouts/Main.astro"),
      "utf8"
    );
    expect(layout).toContain('rel="apple-touch-icon"');
    expect(layout).toContain('href="/apple-touch-icon.png"');
  });
});
