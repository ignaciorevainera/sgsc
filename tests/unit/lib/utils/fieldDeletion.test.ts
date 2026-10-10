import { describe, it, expect, vi } from "vitest";
import { checkFieldDeletable } from "@/lib/utils/fieldDeletion";

describe("fieldDeletion utility", () => {
  it("allows deletion when field has zero matches", async () => {
    const mockSupabase = {
      from: vi.fn().mockReturnValue({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockResolvedValue({
            count: 0,
            error: null,
          }),
        }),
      }),
    } as any;

    const result = await checkFieldDeletable(mockSupabase, "field-uuid-1");
    expect(result.canDelete).toBe(true);
    expect(result.matchCount).toBe(0);
  });

  it("blocks deletion when field has associated matches", async () => {
    const mockSupabase = {
      from: vi.fn().mockReturnValue({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockResolvedValue({
            count: 5,
            error: null,
          }),
        }),
      }),
    } as any;

    const result = await checkFieldDeletable(mockSupabase, "field-uuid-1");
    expect(result.canDelete).toBe(false);
    expect(result.matchCount).toBe(5);
    expect(result.reason).toContain("5 partido");
  });

  it("handles database errors gracefully and blocks deletion", async () => {
    const mockSupabase = {
      from: vi.fn().mockReturnValue({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockResolvedValue({
            count: null,
            error: { message: "DB timeout" },
          }),
        }),
      }),
    } as any;

    const result = await checkFieldDeletable(mockSupabase, "field-uuid-1");
    expect(result.canDelete).toBe(false);
    expect(result.reason).toContain("Error al verificar integridad");
  });
});
