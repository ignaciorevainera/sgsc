import { describe, it, expect } from "vitest";
import { clearFilters } from "../../../src/lib/ux/filters";

describe("players filters logic", () => {
  it("clears players filter keys", () => {
    const url = new URL("http://localhost:4321/players?search=messi&sort=points");
    const cleared = clearFilters(url, ["search", "sort"]);
    expect(cleared.search).toBe("");
  });
});
