import { describe, it, expect } from "vitest";
import { withAlpha } from "@/lib/ux/chartTheme";

describe("chartTheme helpers (DUP-08)", () => {
  it("withAlpha converts rgb color to rgba with provided opacity", () => {
    expect(withAlpha("rgb(100, 150, 200)", 0.5)).toBe("rgba(100, 150, 200,0.5)");
  });
});
