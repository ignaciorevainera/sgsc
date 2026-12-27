import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("astro:middleware", () => ({
  defineMiddleware: (fn: any) => fn,
}));

vi.mock("@/lib/supabase", () => ({
  createAstroSupabase: () => ({
    auth: {
      getSession: vi.fn().mockResolvedValue({ data: { session: null } }),
      getUser: vi.fn().mockResolvedValue({ data: { user: null } }),
    },
    from: vi.fn(),
  }),
}));

describe("Trailing slash canonical redirects", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it("redirects /ranking/ to /ranking with 308", async () => {
    const { onRequest } = await import("../../../src/middleware");
    const mockContext: any = {
      url: new URL("https://sgsc.vercel.app/ranking/?season=2026"),
      request: new Request("https://sgsc.vercel.app/ranking/?season=2026"),
      locals: {},
      redirect: vi.fn((path: string, status: number) =>
        new Response(null, { status, headers: { Location: path } }),
      ),
    };

    const response = await onRequest(mockContext, vi.fn());

    expect(mockContext.redirect).toHaveBeenCalledWith("/ranking?season=2026", 308);
    expect(response).toBeInstanceOf(Response);
    expect((response as Response).status).toBe(308);
  });
});
