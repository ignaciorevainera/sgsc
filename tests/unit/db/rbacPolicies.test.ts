import { describe, it, expect } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

describe("Database RBAC Policies and Security Invoker Migration (SEC-03, SEC-12)", () => {
  const migrationPath = resolve(
    process.cwd(),
    "supabase/migrations/20260928220000_rbac_and_security_invoker.sql",
  );

  it("migration file exists", () => {
    expect(existsSync(migrationPath)).toBe(true);
  });

  it("grants admin role to current admin user metadata", () => {
    const content = readFileSync(migrationPath, "utf-8");
    expect(content).toMatch(/UPDATE\s+auth\.users/i);
    expect(content).toMatch(/ignacio\.revainera@hotmail\.com/i);
    expect(content).toMatch(/raw_app_meta_data/i);
    expect(content).toMatch(/"role":\s*"admin"/i);
  });

  it("drops open authenticated policies and creates role-based admin policies on players, matches, match_players", () => {
    const content = readFileSync(migrationPath, "utf-8");
    expect(content).toMatch(/DROP POLICY IF EXISTS/i);
    expect(content).toMatch(/auth\.jwt\(\)\s*->\s*'app_metadata'\s*->>\s*'role'\s*\)\s*=\s*'admin'/i);
    expect(content).toMatch(/ON\s+public\.players/i);
    expect(content).toMatch(/ON\s+public\.matches/i);
    expect(content).toMatch(/ON\s+public\.match_players/i);
  });

  it("checks admin role inside create_complete_match RPC", () => {
    const content = readFileSync(migrationPath, "utf-8");
    expect(content).toMatch(/CREATE OR REPLACE FUNCTION public\.create_complete_match/i);
    expect(content).toMatch(/auth\.jwt\(\)\s*->\s*'app_metadata'\s*->>\s*'role'/i);
    expect(content).toMatch(/RAISE EXCEPTION/i);
  });

  it("legacy migration includes WITH (security_invoker = true)", () => {
    const legacyPath = resolve(
      process.cwd(),
      "supabase/migrations/20260822231446_create_stats_views_20260820.sql",
    );
    const content = readFileSync(legacyPath, "utf-8");
    expect(content).toMatch(/WITH\s*\(\s*security_invoker\s*=\s*true\s*\)/i);
  });
});
