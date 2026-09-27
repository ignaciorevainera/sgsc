import { describe, it, expect } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

describe("Database view_top_duos Migration", () => {
  const migrationPath = resolve(
    process.cwd(),
    "supabase/migrations/20260927191000_create_view_top_duos.sql"
  );

  it("migration file exists", () => {
    expect(existsSync(migrationPath)).toBe(true);
  });

  it("defines view_top_duos with security_invoker = true", () => {
    const content = readFileSync(migrationPath, "utf-8");
    expect(content).toMatch(/create or replace view view_top_duos/i);
    expect(content).toMatch(/security_invoker\s*=\s*true/i);
  });

  it("contains canonical pair join to avoid duplicates and self-pairing", () => {
    const content = readFileSync(migrationPath, "utf-8");
    expect(content).toMatch(/a\.player_id\s*<\s*b\.player_id/i);
    expect(content).toMatch(/b\.team\s*=\s*a\.team/i);
  });

  it("filters guests out and enforces minimum 3 matches played", () => {
    const content = readFileSync(migrationPath, "utf-8");
    expect(content).toMatch(/p1\.is_guest\s*=\s*false/i);
    expect(content).toMatch(/p2\.is_guest\s*=\s*false/i);
    expect(content).toMatch(/having count\(\*\)\s*>=\s*3/i);
  });

  it("grants select permission to anon and authenticated", () => {
    const content = readFileSync(migrationPath, "utf-8");
    expect(content).toMatch(/grant select on view_top_duos to anon,\s*authenticated;/i);
  });
});
