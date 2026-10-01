import { describe, it, expect } from "vitest";
import * as fs from "node:fs";
import * as path from "node:path";

describe("update_complete_match RPC migration (SEC-13)", () => {
  it("migration file exists and enforces security and transactional rules", () => {
    const migrationPath = path.resolve(
      process.cwd(),
      "supabase/migrations/20261001000000_update_complete_match_rpc.sql"
    );
    expect(fs.existsSync(migrationPath)).toBe(true);

    const sql = fs.readFileSync(migrationPath, "utf-8");

    expect(sql).toMatch(/CREATE\s+OR\s+REPLACE\s+FUNCTION\s+public\.update_complete_match/i);
    expect(sql).toMatch(/SECURITY\s+DEFINER/i);
    expect(sql).toMatch(/SET\s+search_path\s+TO\s+'public'/i);
    expect(sql).toMatch(/auth\.uid\(\)\s+IS\s+NULL/i);
    expect(sql).toMatch(/role.*admin/i);
    expect(sql).toMatch(/UPDATE\s+matches/i);
    expect(sql).toMatch(/DELETE\s+FROM\s+match_players\s+WHERE\s+match_id\s*=\s*p_match_id/i);
    expect(sql).toMatch(/INSERT\s+INTO\s+match_players/i);
    expect(sql).toMatch(/REVOKE\s+EXECUTE\s+ON\s+FUNCTION\s+public\.update_complete_match.*FROM\s+PUBLIC,\s*anon/i);
    expect(sql).toMatch(/GRANT\s+EXECUTE\s+ON\s+FUNCTION\s+public\.update_complete_match.*TO\s+authenticated,\s*service_role/i);
  });
});
