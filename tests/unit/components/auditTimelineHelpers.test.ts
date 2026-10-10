import { describe, it, expect } from "vitest";
import { formatAuditDate } from "@/lib/utils/auditDiff";

describe("auditTimelineHelpers (AUDIT-02)", () => {
  it("formats ISO timestamps into DD/MM/YYYY HH:mm", () => {
    const isoString = "2026-10-04T15:30:00Z";
    const formatted = formatAuditDate(isoString);
    expect(formatted).toMatch(/\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}/);
  });

  it("handles null or empty dates gracefully", () => {
    expect(formatAuditDate(null)).toBe("-");
    expect(formatAuditDate(undefined)).toBe("-");
    expect(formatAuditDate("")).toBe("-");
  });
});
