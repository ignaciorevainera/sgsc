import { describe, it, expect } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

describe("teams loyalty performance and page integrity", () => {
  const migrationPath = resolve(
    process.cwd(),
    "supabase/migrations/20260930100000_create_view_player_team_loyalty.sql"
  );
  const teamsContent = readFileSync(
    resolve(process.cwd(), "src/pages/teams.astro"),
    "utf-8"
  );

  it("includes migration file for view_player_team_loyalty with security_invoker = true", () => {
    expect(existsSync(migrationPath)).toBe(true);
    const sql = readFileSync(migrationPath, "utf-8");
    expect(sql).toContain("CREATE OR REPLACE VIEW public.view_player_team_loyalty");
    expect(sql).toContain("security_invoker = true");
  });

  it("queries view_player_team_loyalty in teams.astro with limit instead of downloading all match_players", () => {
    expect(teamsContent).toContain('from("view_player_team_loyalty")');
    expect(teamsContent).not.toContain('from("match_players")');
  });

  it("uses applyEdgeCache and defines all variables required by the template", () => {
    expect(teamsContent).toContain("applyEdgeCache(Astro)");
    expect(teamsContent).toMatch(/const\s+stats\s*=\s*\{/);
    expect(teamsContent).toMatch(/const\s+hasMatches\s*=/);
    expect(teamsContent).toMatch(/const\s+hasError\s*=/);
  });
});
