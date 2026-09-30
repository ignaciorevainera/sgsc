import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("admin match forms parallelization", () => {
  const createContent = readFileSync(
    resolve(process.cwd(), "src/pages/admin/matches/create.astro"),
    "utf-8"
  );
  const editContent = readFileSync(
    resolve(process.cwd(), "src/pages/admin/matches/edit/[id].astro"),
    "utf-8"
  );

  it("parallelizes players and fields fetching in create.astro via Promise.all", () => {
    expect(createContent).toMatch(/Promise\.all\(\s*\[[\s\S]*?from\("players"\)[\s\S]*?from\("fields"\)[\s\S]*?\]\s*\)/);
  });

  it("parallelizes match, fields, and players fetching in edit/[id].astro via Promise.all", () => {
    expect(editContent).toMatch(/Promise\.all\(\s*\[[\s\S]*?from\("matches"\)[\s\S]*?from\("fields"\)[\s\S]*?from\("players"\)[\s\S]*?\]\s*\)/);
  });
});
