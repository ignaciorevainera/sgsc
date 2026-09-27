import { describe, it, expect } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

describe("Database Foreign Key and Date Indexes Migration", () => {
  const migrationPath = resolve(
    process.cwd(),
    "supabase/migrations/20260927190000_create_indexes_foreign_keys.sql"
  );

  it("migration file exists", () => {
    expect(existsSync(migrationPath)).toBe(true);
  });

  it("contains index on match_players(match_id)", () => {
    const content = readFileSync(migrationPath, "utf-8");
    expect(content).toMatch(/CREATE INDEX IF NOT EXISTS idx_match_players_match_id ON public\.match_players\s*\(\s*match_id\s*\)/i);
  });

  it("contains index on match_players(player_id)", () => {
    const content = readFileSync(migrationPath, "utf-8");
    expect(content).toMatch(/CREATE INDEX IF NOT EXISTS idx_match_players_player_id ON public\.match_players\s*\(\s*player_id\s*\)/i);
  });

  it("contains index on matches(field_id)", () => {
    const content = readFileSync(migrationPath, "utf-8");
    expect(content).toMatch(/CREATE INDEX IF NOT EXISTS idx_matches_field_id ON public\.matches\s*\(\s*field_id\s*\)/i);
  });

  it("contains descending index on matches(date DESC)", () => {
    const content = readFileSync(migrationPath, "utf-8");
    expect(content).toMatch(/CREATE INDEX IF NOT EXISTS idx_matches_date_desc ON public\.matches\s*\(\s*date\s+DESC\s*\)/i);
  });
});
