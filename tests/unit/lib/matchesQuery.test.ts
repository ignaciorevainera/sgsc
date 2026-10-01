import { describe, it, expect, vi } from "vitest";
import { applyMatchFiltersToQuery, calculatePaginationRange, extractAvailableYears } from "../../../src/lib/utils/matchesQuery";

describe("matchesQuery helper", () => {
  it("calculates zero-indexed pagination range correctly", () => {
    expect(calculatePaginationRange(1, 20)).toEqual({ from: 0, to: 19 });
    expect(calculatePaginationRange(2, 20)).toEqual({ from: 20, to: 39 });
    expect(calculatePaginationRange(3, 10)).toEqual({ from: 20, to: 29 });
    expect(calculatePaginationRange(0, 10)).toEqual({ from: 0, to: 9 });
  });

  it("applies year filter as gte and lte date range", () => {
    const mockQuery: any = {
      gte: vi.fn().mockReturnThis(),
      lte: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      not: vi.fn().mockReturnThis(),
      neq: vi.fn().mockReturnThis(),
      or: vi.fn().mockReturnThis(),
    };

    applyMatchFiltersToQuery(mockQuery, {
      year: "2025",
      from: "",
      to: "",
      field_id: "",
      video: "",
      result: "",
    });

    expect(mockQuery.gte).toHaveBeenCalledWith("date", "2025-01-01");
    expect(mockQuery.lte).toHaveBeenCalledWith("date", "2025-12-31");
  });

  it("applies field and result filters when provided", () => {
    const mockQuery: any = {
      gte: vi.fn().mockReturnThis(),
      lte: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
    };

    applyMatchFiltersToQuery(mockQuery, {
      year: "",
      from: "2025-05-01",
      to: "2025-06-01",
      field_id: "field-123",
      video: "",
      result: "light",
    });

    expect(mockQuery.gte).toHaveBeenCalledWith("date", "2025-05-01");
    expect(mockQuery.lte).toHaveBeenCalledWith("date", "2025-06-01");
    expect(mockQuery.eq).toHaveBeenCalledWith("field_id", "field-123");
    expect(mockQuery.eq).toHaveBeenCalledWith("result", "light");
  });

  it("applies video filters correctly", () => {
    const mockQueryWith: any = {
      not: vi.fn().mockReturnThis(),
      neq: vi.fn().mockReturnThis(),
    };

    applyMatchFiltersToQuery(mockQueryWith, {
      video: "with",
    });

    expect(mockQueryWith.not).toHaveBeenCalledWith("video_url", "is", null);
    expect(mockQueryWith.neq).toHaveBeenCalledWith("video_url", "");

    const mockQueryWithout: any = {
      or: vi.fn().mockReturnThis(),
    };

    applyMatchFiltersToQuery(mockQueryWithout, {
      video: "without",
    });

    expect(mockQueryWithout.or).toHaveBeenCalledWith("video_url.is.null,video_url.eq.''");
  });

  describe("extractAvailableYears", () => {
    it("extracts and sorts unique non-null years descending", () => {
      const input = [{ year: 2023 }, { year: 2025 }, { year: 2024 }];
      expect(extractAvailableYears(input)).toEqual([2025, 2024, 2023]);
    });

    it("handles null, undefined, or empty array input gracefully", () => {
      expect(extractAvailableYears(null)).toEqual([]);
      expect(extractAvailableYears(undefined)).toEqual([]);
      expect(extractAvailableYears([])).toEqual([]);
    });

    it("filters out null or invalid year entries", () => {
      const input = [{ year: 2024 }, { year: null }, { year: NaN }];
      expect(extractAvailableYears(input)).toEqual([2024]);
    });
  });
});
