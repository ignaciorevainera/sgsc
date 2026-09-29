import { describe, it, expect, vi, beforeEach } from "vitest";

const mockFrom = vi.fn();
vi.mock("@/lib/supabase", () => ({
  createAstroSupabase: () => ({
    from: mockFrom,
    auth: {
      getUser: vi.fn().mockResolvedValue({ data: { user: { id: "admin-1" } } }),
    },
  }),
}));

describe("API Internal Error Sanitization (SEC-10)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("GET /api/health sanitizes database error message to generic failed status", async () => {
    mockFrom.mockReturnValue({
      select: vi.fn().mockReturnValue({
        limit: vi.fn().mockResolvedValue({
          error: { message: "pg_hba.conf rejects connection for user 'postgres'" },
        }),
      }),
    });

    const { GET } = await import("../../../src/pages/api/health");
    const mockContext: any = { request: new Request("https://sgsc.club/api/health") };
    const response = await GET(mockContext);
    const body = await response.json();

    expect(response.status).toBe(500);
    expect(body.status).toBe("error");
    expect(body.message).toBe("Database connection failed");
    expect(body.message).not.toContain("pg_hba");
  });

  it("GET /api/players returns generic Internal server error without leaking Postgres message", async () => {
    mockFrom.mockReturnValue({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          order: vi.fn().mockReturnValue({
            order: vi.fn().mockResolvedValue({
              data: null,
              error: { message: "relation 'players' does not exist (SQLSTATE 42P01)" },
            }),
          }),
        }),
      }),
    });

    const { GET } = await import("../../../src/pages/api/players");
    const mockContext: any = {
      request: new Request("https://sgsc.club/api/players"),
      cookies: { get: () => undefined, set: () => {} },
    };
    const response = await GET(mockContext);
    const body = await response.json();

    expect(response.status).toBe(500);
    expect(body.error).toBe("Internal server error");
    expect(body.error).not.toContain("42P01");
  });

  it("GET /api/search returns generic Internal server error without leaking column errors", async () => {
    const errorChain: any = {
      select: vi.fn(() => errorChain),
      eq: vi.fn(() => errorChain),
      order: vi.fn(() => errorChain),
      limit: vi.fn(() => errorChain),
    };
    errorChain.then = (resolve: any) =>
      Promise.resolve({
        data: null,
        error: { message: "column view_player_stats_all_time.secret_col does not exist" },
      }).then(resolve);

    mockFrom.mockReturnValue(errorChain);

    const { GET } = await import("../../../src/pages/api/search");
    const mockContext: any = {
      request: new Request("https://sgsc.club/api/search"),
      cookies: { get: vi.fn(), set: vi.fn() },
    };
    const response = await GET(mockContext);
    const body = await response.json();

    expect(response.status).toBe(500);
    expect(body.error).toBe("Internal server error");
    expect(body.error).not.toContain("secret_col");
  });
});
