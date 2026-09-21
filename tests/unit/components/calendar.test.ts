import { describe, it, expect } from "vitest";
import fs from "node:fs";

describe("Calendar components", () => {
  it("ContributionGraph.astro exists", () => {
    expect(
      fs.existsSync("src/components/features/calendar/ContributionGraph.astro")
    ).toBe(true);
  });

  it("YearStats.astro exists", () => {
    expect(
      fs.existsSync("src/components/features/calendar/YearStats.astro")
    ).toBe(true);
  });

  it("GraphLegend.astro exists", () => {
    expect(
      fs.existsSync("src/components/features/calendar/GraphLegend.astro")
    ).toBe(true);
  });

  it("calendar.astro page exists", () => {
    expect(fs.existsSync("src/pages/calendar.astro")).toBe(true);
  });
});
