import { describe, it, expect, vi } from "vitest";
import { createChartGradient, withAlpha } from "@/lib/ux/chartTheme";

describe("chartTheme helpers (DUP-08)", () => {
  it("withAlpha converts rgb color to rgba with provided opacity", () => {
    expect(withAlpha("rgb(100, 150, 200)", 0.5)).toBe("rgba(100, 150, 200,0.5)");
  });

  it("returns fallback color with alpha when chartArea is null", () => {
    const res = createChartGradient({} as any, null, "rgb(100, 100, 100)", 0.1, 0.4);
    expect(res).toBe("rgba(100, 100, 100,0.1)");
  });

  it("creates linear gradient on canvas context when chartArea is present", () => {
    const addColorStop = vi.fn();
    const mockCtx = {
      createLinearGradient: vi.fn().mockReturnValue({ addColorStop }),
    } as unknown as CanvasRenderingContext2D;

    const res = createChartGradient(mockCtx, { bottom: 100, top: 0 }, "rgb(50, 50, 50)", 0.05, 0.4);

    expect(mockCtx.createLinearGradient).toHaveBeenCalledWith(0, 100, 0, 0);
    expect(addColorStop).toHaveBeenCalledWith(0, "rgba(50, 50, 50,0.05)");
    expect(addColorStop).toHaveBeenCalledWith(1, "rgba(50, 50, 50,0.4)");
    expect(res).toHaveProperty("addColorStop");
  });
});
