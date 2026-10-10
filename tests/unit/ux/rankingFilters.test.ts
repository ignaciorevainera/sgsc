import { describe, it, expect } from "vitest";
import { clearFilters } from "../../../src/lib/ux/filters";

describe("ranking filters logic", () => {
  it("clears active ranking filters correctly", () => {
    const url = new URL("http://localhost:4321/ranking?season=2024&sort=wins&mode=detailed&min_matches=5");
    const cleared = clearFilters(url, ["season", "sort", "mode", "min_matches"]);
    expect(cleared.searchParams.get("season")).toBeNull();
    expect(cleared.searchParams.get("sort")).toBeNull();
    expect(cleared.searchParams.get("mode")).toBeNull();
    expect(cleared.searchParams.get("min_matches")).toBeNull();
  });
});
