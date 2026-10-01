import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { MemoryRateLimiter, getClientIp } from "@/lib/utils/rateLimit";

describe("MemoryRateLimiter (SEC-08)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("allows up to maxAttempts within windowMs", () => {
    const limiter = new MemoryRateLimiter({ maxAttempts: 3, windowMs: 10000 });
    const ip = "192.168.1.1";

    const res1 = limiter.check(ip);
    expect(res1.allowed).toBe(true);
    expect(res1.remaining).toBe(2);

    const res2 = limiter.check(ip);
    expect(res2.allowed).toBe(true);
    expect(res2.remaining).toBe(1);

    const res3 = limiter.check(ip);
    expect(res3.allowed).toBe(true);
    expect(res3.remaining).toBe(0);

    const res4 = limiter.check(ip);
    expect(res4.allowed).toBe(false);
    expect(res4.remaining).toBe(0);
    expect(res4.resetMs).toBeGreaterThan(0);
    expect(res4.resetMs).toBeLessThanOrEqual(10000);
  });

  it("uses default options (5 attempts, 60000ms window)", () => {
    const limiter = new MemoryRateLimiter();
    const ip = "10.0.0.1";

    for (let i = 0; i < 5; i++) {
      const res = limiter.check(ip);
      expect(res.allowed).toBe(true);
    }

    const blocked = limiter.check(ip);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.resetMs).toBeGreaterThan(0);
  });

  it("resets attempts when time advances beyond windowMs", () => {
    const limiter = new MemoryRateLimiter({ maxAttempts: 2, windowMs: 5000 });
    const ip = "10.0.0.2";

    expect(limiter.check(ip).allowed).toBe(true);
    expect(limiter.check(ip).allowed).toBe(true);
    expect(limiter.check(ip).allowed).toBe(false);

    vi.advanceTimersByTime(5001);

    const fresh = limiter.check(ip);
    expect(fresh.allowed).toBe(true);
    expect(fresh.remaining).toBe(1);
  });

  it("maintains key isolation across different IP addresses", () => {
    const limiter = new MemoryRateLimiter({ maxAttempts: 1, windowMs: 5000 });
    const ip1 = "10.0.0.10";
    const ip2 = "10.0.0.11";

    expect(limiter.check(ip1).allowed).toBe(true);
    expect(limiter.check(ip1).allowed).toBe(false);

    expect(limiter.check(ip2).allowed).toBe(true);
  });

  it("reset(key) clears the attempt counter for that specific key", () => {
    const limiter = new MemoryRateLimiter({ maxAttempts: 2, windowMs: 5000 });
    const ip = "10.0.0.20";

    limiter.check(ip);
    limiter.check(ip);
    expect(limiter.check(ip).allowed).toBe(false);

    limiter.reset(ip);

    const afterReset = limiter.check(ip);
    expect(afterReset.allowed).toBe(true);
    expect(afterReset.remaining).toBe(1);
  });

  it("clear() clears all stored attempts", () => {
    const limiter = new MemoryRateLimiter({ maxAttempts: 1, windowMs: 5000 });
    limiter.check("ip-1");
    limiter.check("ip-2");
    expect(limiter.check("ip-1").allowed).toBe(false);
    expect(limiter.check("ip-2").allowed).toBe(false);

    limiter.clear();

    expect(limiter.check("ip-1").allowed).toBe(true);
    expect(limiter.check("ip-2").allowed).toBe(true);
  });
});

describe("getClientIp helper (SEC-08)", () => {
  it("extracts the first IP from x-forwarded-for header with multiple IPs", () => {
    const request = new Request("https://sgsc.club/login", {
      headers: {
        "x-forwarded-for": "203.0.113.195, 70.41.3.18, 150.172.238.178",
      },
    });
    expect(getClientIp(request)).toBe("203.0.113.195");
  });

  it("extracts x-real-ip if x-forwarded-for is missing", () => {
    const request = new Request("https://sgsc.club/login", {
      headers: {
        "x-real-ip": "198.51.100.1",
      },
    });
    expect(getClientIp(request)).toBe("198.51.100.1");
  });

  it("falls back to unknown if no IP headers are present", () => {
    const request = new Request("https://sgsc.club/login");
    expect(getClientIp(request)).toBe("unknown");
  });
});
