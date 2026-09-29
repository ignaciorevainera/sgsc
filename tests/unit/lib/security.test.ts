import { describe, it, expect } from "vitest";
import { serializeJsonLd } from "../../../src/lib/utils/security";

describe("serializeJsonLd Security Helper (SEC-09)", () => {
  it("escapes '<' characters to '\\u003c'", () => {
    const maliciousPayload = {
      "@context": "https://schema.org",
      "@type": "Person",
      name: "</script><script>alert('xss')</script>",
      description: "Test <tag> and <script>",
    };

    const serialized = serializeJsonLd(maliciousPayload);

    expect(serialized).not.toContain("<");
    expect(serialized).toContain("\\u003c/script>\\u003cscript>alert('xss')\\u003c/script>");
  });

  it("produces valid JSON when parsed back", () => {
    const data = {
      name: "Nacho <Capitán>",
      score: 42,
      active: true,
    };

    const serialized = serializeJsonLd(data);
    const parsed = JSON.parse(serialized);

    expect(parsed.name).toBe("Nacho <Capitán>");
    expect(parsed.score).toBe(42);
    expect(parsed.active).toBe(true);
  });
});
