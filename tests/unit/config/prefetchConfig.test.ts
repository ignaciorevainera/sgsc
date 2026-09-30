import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("astro prefetch configuration", () => {
  const configContent = readFileSync(
    resolve(process.cwd(), "astro.config.mjs"),
    "utf-8"
  );

  it("disables prefetchAll and configures tap strategy to avoid function burst invocations", () => {
    expect(configContent).toContain("prefetchAll: false");
    expect(configContent).toContain('defaultStrategy: "tap"');
  });
});
