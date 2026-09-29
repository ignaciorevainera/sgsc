import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("Vercel Security Headers (SEC-11)", () => {
  it("vercel.json configures HSTS and CSP headers for all routes", () => {
    const configPath = resolve(process.cwd(), "vercel.json");
    const raw = readFileSync(configPath, "utf-8");
    const config = JSON.parse(raw);

    const globalHeadersConfig = config.headers?.find(
      (entry: any) => entry.source === "/(.*)",
    );
    expect(globalHeadersConfig).toBeDefined();

    const headersMap: Record<string, string> = {};
    for (const h of globalHeadersConfig.headers) {
      headersMap[h.key] = h.value;
    }

    expect(headersMap["Strict-Transport-Security"]).toBe(
      "max-age=63072000; includeSubDomains; preload",
    );
    expect(headersMap["Content-Security-Policy"]).toBeDefined();
    expect(headersMap["Content-Security-Policy"]).toContain("default-src 'self'");
    expect(headersMap["Content-Security-Policy"]).toContain("https://*.supabase.co");
    expect(headersMap["Content-Security-Policy"]).toContain("https://vitals.vercel-insights.com");
  });
});
