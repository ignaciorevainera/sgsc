import { describe, it, expect } from "vitest";
import { clearFilters } from "../../../src/lib/ux/filters";

describe("fields filters logic", () => {
  it("clears fields filter keys", () => {
    const url = new URL("http://localhost:4321/fields?city=Rosario&sort=name");
    const cleared = clearFilters(url, ["city", "sort"]);
    expect(cleared.search).toBe("");
  });
});
