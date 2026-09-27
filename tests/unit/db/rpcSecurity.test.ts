import { describe, it, expect } from "vitest";
import * as fs from "node:fs";
import * as path from "node:path";

describe("RPC Security Migration (SEC-01)", () => {
  it("migration file exists and contains strict revocation of anon and PUBLIC", () => {
    const migrationPath = path.resolve(
      process.cwd(),
      "supabase/migrations/20260927181000_revoke_anon_create_complete_match.sql"
    );
    expect(fs.existsSync(migrationPath)).toBe(true);

    const sql = fs.readFileSync(migrationPath, "utf-8");

    expect(sql).toMatch(/REVOKE\s+EXECUTE\s+ON\s+FUNCTION\s+public\.create_complete_match/i);
    expect(sql).toMatch(/FROM\s+PUBLIC/i);
    expect(sql).toMatch(/FROM\s+anon/i);
    expect(sql).toMatch(/GRANT\s+EXECUTE\s+ON\s+FUNCTION\s+public\.create_complete_match.*TO\s+authenticated/i);
    expect(sql).toMatch(/auth\.uid\(\)\s+IS\s+NULL/i);
  });
});
