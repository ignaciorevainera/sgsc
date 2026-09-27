import { describe, it, expect, vi } from "vitest";

vi.mock("astro:middleware", () => ({
  defineMiddleware: (fn: any) => fn,
}));

describe("Middleware SSR Supabase Client Injection", () => {
  it("injects supabase client into context.locals", async () => {
    vi.stubEnv("SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("SUPABASE_KEY", "example-anon-key");

    const { onRequest } = await import("../../../src/middleware");
    const mockContext: any = {
      url: new URL("https://sgsc.club/admin"),
      request: new Request("https://sgsc.club/admin"),
      locals: {},
      redirect: vi.fn(),
    };
    const mockNext = vi.fn().mockResolvedValue(new Response("OK"));

    await onRequest(mockContext, mockNext);

    expect(mockContext.locals.supabase).toBeDefined();
    expect(typeof mockContext.locals.supabase.from).toBe("function");
  });
});
