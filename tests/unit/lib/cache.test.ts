import { describe, it, expect, vi } from "vitest";
import { applyEdgeCache } from "../../../src/lib/utils/cache";

describe("applyEdgeCache", () => {
  it("sets private no-cache headers when active session is present", () => {
    const headersMap = new Map<string, string>();
    const mockAstro = {
      locals: {
        session: { access_token: "xyz" },
      },
      response: {
        headers: {
          set: vi.fn((k: string, v: string) => headersMap.set(k, v)),
          append: vi.fn(),
        },
      },
    };

    applyEdgeCache(mockAstro as any);

    expect(mockAstro.response.headers.set).toHaveBeenCalledWith(
      "Cache-Control",
      "private, no-cache, no-store, must-revalidate"
    );
    expect(mockAstro.response.headers.append).not.toHaveBeenCalled();
  });

  it("sets public cache with Vary: Cookie when no session is present", () => {
    const mockAstro = {
      locals: {
        session: null,
      },
      response: {
        headers: {
          set: vi.fn(),
          append: vi.fn(),
        },
      },
    };

    applyEdgeCache(mockAstro as any);

    expect(mockAstro.response.headers.set).toHaveBeenCalledWith(
      "Cache-Control",
      "public, max-age=30, s-maxage=60, stale-while-revalidate=120"
    );
    expect(mockAstro.response.headers.append).toHaveBeenCalledWith("Vary", "Cookie");
  });
});
