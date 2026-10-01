import { readFileSync } from "fs";
import { resolve } from "path";
import { describe, expect, it } from "vitest";

describe("calendar.astro & ContributionGraph.astro optimization (PERF-SSR-02 & DUP-12)", () => {
  const calendarPath = resolve(__dirname, "../../../src/pages/calendar.astro");
  const calendarContent = readFileSync(calendarPath, "utf-8");

  const graphPath = resolve(
    __dirname,
    "../../../src/components/features/calendar/ContributionGraph.astro"
  );
  const graphContent = readFileSync(graphPath, "utf-8");

  it("imports and consumes extractAvailableYears from @/lib/utils/matchesQuery", () => {
    expect(calendarContent).toMatch(/import\s*\{[^}]*extractAvailableYears[^}]*\}\s*from\s*["']@\/lib\/utils\/matchesQuery["']/);
    expect(calendarContent).toContain("extractAvailableYears(");
  });

  it("queries view_totals_yearly", () => {
    expect(calendarContent).toContain('from("view_totals_yearly")');
  });

  it("applies date bounds .gte('date', ...) and .lte('date', ...)", () => {
    expect(calendarContent).toContain('.gte("date"');
    expect(calendarContent).toContain('.lte("date"');
  });

  it("uses applyEdgeCache(Astro) instead of static manual Cache-Control header", () => {
    expect(calendarContent).toContain("applyEdgeCache(Astro)");
    expect(calendarContent).not.toContain('"public, max-age=60, s-maxage=300, stale-while-revalidate=600"');
  });

  it("renders only active year match cards without iterating over all years data in template", () => {
    expect(calendarContent).not.toContain("calendarYearsData.map");
  });

  it("ContributionGraph uses responsive touch-friendly square sizes h-3.5 w-3.5 sm:h-4 sm:w-4", () => {
    expect(graphContent).toContain("h-3.5 w-3.5 sm:h-4 sm:w-4");
    expect(graphContent).toContain("w-3.5 sm:w-4");
    expect(graphContent).toContain("h-3.5 sm:h-4");
  });
});
