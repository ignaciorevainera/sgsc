import { describe, it, expect } from "vitest";
import { unwrapRelation } from "@/lib/supabase";

describe("unwrapRelation (DUP-10)", () => {
  it("unwraps single element from array", () => {
    const item = { id: "p1", name: "Player 1" };
    expect(unwrapRelation([item])).toEqual(item);
  });

  it("returns null for empty array", () => {
    expect(unwrapRelation([])).toBeNull();
  });

  it("returns object directly when not an array", () => {
    const item = { id: "p2", name: "Player 2" };
    expect(unwrapRelation(item)).toEqual(item);
  });

  it("returns null when input is null or undefined", () => {
    expect(unwrapRelation(null)).toBeNull();
    expect(unwrapRelation(undefined)).toBeNull();
  });
});
