import { describe, it, expect } from "vitest";
import { calculatePercentage } from "@/lib/utils/math";

describe("calculatePercentage (DUP-14)", () => {
  it("calculates integer percentage correctly when decimals is 0 (default)", () => {
    expect(calculatePercentage(5, 10)).toBe(50);
    expect(calculatePercentage(1, 3)).toBe(33);
    expect(calculatePercentage(2, 3)).toBe(67);
  });

  it("calculates decimal percentage correctly when decimals is specified", () => {
    expect(calculatePercentage(1, 3, 2)).toBe(33.33);
    expect(calculatePercentage(1, 8, 1)).toBe(12.5);
  });

  it("returns 0 safely on zero or negative total", () => {
    expect(calculatePercentage(10, 0)).toBe(0);
    expect(calculatePercentage(10, -5)).toBe(0);
  });

  it("returns 0 safely on non-finite or NaN inputs", () => {
    expect(calculatePercentage(NaN, 10)).toBe(0);
    expect(calculatePercentage(5, NaN)).toBe(0);
    expect(calculatePercentage(Infinity, 10)).toBe(0);
    expect(calculatePercentage(5, Infinity)).toBe(0);
  });
});
