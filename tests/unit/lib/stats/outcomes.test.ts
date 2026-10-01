import { describe, it, expect } from "vitest";
import { getOutcomeConfig, OUTCOME_CONFIGS } from "@/lib/stats/outcomes";

describe("outcomes configuration (DUP-11)", () => {
  it("provides correct config for Victory (W)", () => {
    const config = getOutcomeConfig("W");
    expect(config.label).toBe("Victoria");
    expect(config.color).toBe("text-success");
    expect(config.bg).toBe("bg-success/10");
    expect(config.icon).toContain("trophy");
  });

  it("provides correct config for Defeat (L)", () => {
    const config = getOutcomeConfig("L");
    expect(config.label).toBe("Derrota");
    expect(config.color).toBe("text-error");
    expect(config.bg).toBe("bg-error/10");
    expect(config.icon).toContain("close");
  });

  it("provides correct config for Draw (D)", () => {
    const config = getOutcomeConfig("D");
    expect(config.label).toBe("Empate");
    expect(config.color).toBe("text-warning");
    expect(config.bg).toBe("bg-warning/10");
    expect(config.icon).toContain("equal");
  });

  it("falls back to Defeat config on unknown outcome", () => {
    const config = getOutcomeConfig("unknown");
    expect(config).toEqual(OUTCOME_CONFIGS.L);
  });
});
