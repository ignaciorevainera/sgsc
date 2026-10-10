import { describe, it, expect } from "vitest";
import { clearFilters } from "../../../src/lib/ux/filters";

describe("matches filters logic", () => {
  it("clears all match filter keys", () => {
    const url = new URL("http://localhost:4321/matches?year=2024&from=2024-01-01&to=2024-12-31&field_id=1&video=with&result=light&page=2");
    const cleared = clearFilters(url, ["year", "from", "to", "field_id", "video", "result", "page"]);
    expect(cleared.search).toBe("");
  });
});
