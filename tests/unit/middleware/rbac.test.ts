import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("astro:middleware", () => ({
  defineMiddleware: (fn: any) => fn,
}));

const mockGetUser = vi.fn();
const mockGetSession = vi.fn();

vi.mock("@/lib/supabase", () => ({
  createAstroSupabase: () => ({
    auth: {
      getUser: mockGetUser,
      getSession: mockGetSession,
    },
    from: vi.fn(),
  }),
}));

describe("Middleware RBAC Protection (SEC-03)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetSession.mockResolvedValue({ data: { session: null } });
  });

  it("redirects unauthenticated users from /admin to /login", async () => {
    mockGetUser.mockResolvedValue({ data: { user: null } });

    const { onRequest } = await import("../../../src/middleware");
    const mockContext: any = {
      url: new URL("https://sgsc.club/admin/matches"),
      request: new Request("https://sgsc.club/admin/matches", {
        headers: { cookie: "sb-access-token=test" },
      }),
      locals: {},
      redirect: vi.fn((path) => new Response(null, { status: 302, headers: { Location: path } })),
    };
    const mockNext = vi.fn();

    await onRequest(mockContext, mockNext);

    expect(mockContext.redirect).toHaveBeenCalledWith("/login");
    expect(mockNext).not.toHaveBeenCalled();
  });

  it("redirects authenticated non-admin users to /login?error=unauthorized", async () => {
    mockGetSession.mockResolvedValue({
      data: {
        session: {
          user: {
            id: "u123",
            app_metadata: { role: "authenticated" },
          },
        } as any,
      },
    });
    mockGetUser.mockResolvedValue({
      data: {
        user: {
          id: "u123",
          app_metadata: { role: "authenticated" },
        },
      },
    });

    const { onRequest } = await import("../../../src/middleware");
    const mockContext: any = {
      url: new URL("https://sgsc.club/admin/players"),
      request: new Request("https://sgsc.club/admin/players", {
        headers: { cookie: "sb-access-token=test" },
      }),
      locals: {},
      redirect: vi.fn((path) => new Response(null, { status: 302, headers: { Location: path } })),
    };
    const mockNext = vi.fn();

    await onRequest(mockContext, mockNext);

    expect(mockContext.redirect).toHaveBeenCalledWith("/login?error=unauthorized");
    expect(mockNext).not.toHaveBeenCalled();
    expect(mockContext.locals.session).toBeNull();
    expect(mockContext.locals.user).toBeNull();
  });

  it("allows access to /admin when user has admin role in app_metadata", async () => {
    const adminUser = {
      id: "u-admin",
      app_metadata: { role: "admin" },
    };
    mockGetSession.mockResolvedValue({
      data: {
        session: { user: adminUser } as any,
      },
    });
    mockGetUser.mockResolvedValue({ data: { user: adminUser } });

    const { onRequest } = await import("../../../src/middleware");
    const mockContext: any = {
      url: new URL("https://sgsc.club/admin"),
      request: new Request("https://sgsc.club/admin", {
        headers: { cookie: "sb-access-token=test" },
      }),
      locals: {},
      redirect: vi.fn(),
    };
    const mockNext = vi.fn().mockResolvedValue(new Response("OK"));

    const response = await onRequest(mockContext, mockNext);

    expect(mockContext.redirect).not.toHaveBeenCalled();
    expect(mockNext).toHaveBeenCalled();
    expect(mockContext.locals.user).toEqual(adminUser);
    expect(response.status).toBe(200);
  });
});
