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

describe("CSRF Hardening for Mutations and Login (SEC-07)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("blocks cross-site POST request to /login with 403 Forbidden", async () => {
    const { onRequest } = await import("../../../src/middleware");
    const mockContext: any = {
      url: new URL("https://sgsc.club/login"),
      request: new Request("https://sgsc.club/login", {
        method: "POST",
        headers: {
          "sec-fetch-site": "cross-site",
          origin: "https://attacker.com",
        },
      }),
      locals: {},
      redirect: vi.fn(),
    };
    const mockNext = vi.fn();

    const response = await onRequest(mockContext, mockNext);

    expect(response.status).toBe(403);
    expect(mockNext).not.toHaveBeenCalled();
  });

  it("blocks cross-site PUT/PATCH/DELETE requests to /api/ or /admin", async () => {
    const { onRequest } = await import("../../../src/middleware");
    const methods = ["PUT", "PATCH", "DELETE"];

    for (const method of methods) {
      const mockContext: any = {
        url: new URL("https://sgsc.club/api/players"),
        request: new Request("https://sgsc.club/api/players", {
          method,
          headers: {
            origin: "https://evil.com",
          },
        }),
        locals: {},
        redirect: vi.fn(),
      };
      const mockNext = vi.fn();

      const response = await onRequest(mockContext, mockNext);

      expect(response.status).toBe(403);
      expect(mockNext).not.toHaveBeenCalled();
    }
  });

  it("allows same-origin POST requests to /login and /admin", async () => {
    const { onRequest } = await import("../../../src/middleware");
    const mockContext: any = {
      url: new URL("https://sgsc.club/login"),
      request: new Request("https://sgsc.club/login", {
        method: "POST",
        headers: {
          origin: "https://sgsc.club",
        },
      }),
      locals: {},
      redirect: vi.fn(),
    };
    const mockNext = vi.fn().mockResolvedValue(new Response("OK"));

    const response = await onRequest(mockContext, mockNext);

    expect(response.status).toBe(200);
    expect(mockNext).toHaveBeenCalled();
  });
});
