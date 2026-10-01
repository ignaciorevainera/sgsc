import { describe, it, expect, vi, beforeEach } from "vitest";
import { loginRateLimiter } from "@/lib/utils/rateLimit";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("Login Rate Limiting Integration (SEC-08)", () => {
  beforeEach(() => {
    loginRateLimiter.clear();
  });

  it("login.astro imports and uses getClientIp and loginRateLimiter", () => {
    const file = resolve(process.cwd(), "src/pages/login.astro");
    const content = readFileSync(file, "utf-8");
    expect(content).toMatch(/import\s*\{\s*[^}]*\bloginRateLimiter\b[^}]*\}\s*from\s*["']@\/lib\/utils\/rateLimit["']/);
    expect(content).toMatch(/import\s*\{\s*[^}]*\bgetClientIp\b[^}]*\}\s*from\s*["']@\/lib\/utils\/rateLimit["']/);
    expect(content).toMatch(/loginRateLimiter\.check\(/);
    expect(content).toMatch(/Astro\.response\.status\s*=\s*429/);
    expect(content).toMatch(/Retry-After/);
    expect(content).toMatch(/loginRateLimiter\.reset\(/);
  });

  it("rate limiter blocks 6th consecutive attempt for same IP", () => {
    const ip = "192.0.2.1";

    for (let i = 0; i < 5; i++) {
      const res = loginRateLimiter.check(ip);
      expect(res.allowed).toBe(true);
    }

    const blocked = loginRateLimiter.check(ip);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.resetMs).toBeGreaterThan(0);
  });

  it("successful login reset clears rate limit counter", () => {
    const ip = "192.0.2.2";

    loginRateLimiter.check(ip);
    loginRateLimiter.check(ip);
    loginRateLimiter.reset(ip);

    const check = loginRateLimiter.check(ip);
    expect(check.allowed).toBe(true);
    expect(check.remaining).toBe(4);
  });
});
