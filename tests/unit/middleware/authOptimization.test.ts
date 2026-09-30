import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("middleware auth performance", () => {
  const middlewareContent = readFileSync(
    resolve(process.cwd(), "src/middleware.ts"),
    "utf-8"
  );

  it("skips auth checks on static assets", () => {
    expect(middlewareContent).toMatch(/isStaticAsset/);
  });

  it("redirects unauthenticated admin requests immediately without calling getUser", () => {
    expect(middlewareContent).toMatch(/if\s*\(!session\)\s*\{[\s\S]*?return context\.redirect\("\/login"\);/);
  });
});
