import { describe, it, expect } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { execSync } from "node:child_process";

describe("Auditoría de Secretos y Configuración Local (SEC-04)", () => {
  const rootDir = resolve(process.cwd());

  it("opencode.jsonc debe estar ignorado en .gitignore", () => {
    const gitignorePath = resolve(rootDir, ".gitignore");
    expect(existsSync(gitignorePath)).toBe(true);

    const gitignoreContent = readFileSync(gitignorePath, "utf-8");
    expect(gitignoreContent).toMatch(/opencode\.jsonc/);

    const isIgnored = execSync("git check-ignore opencode.jsonc", { encoding: "utf-8" }).trim();
    expect(isIgnored).toBe("opencode.jsonc");
  });

  it("opencode.example.jsonc debe existir y no contener claves hardcodeadas", () => {
    const examplePath = resolve(rootDir, "opencode.example.jsonc");
    expect(existsSync(examplePath)).toBe(true);

    const content = readFileSync(examplePath, "utf-8");
    expect(content).not.toContain("ctx7sk-5480ef2e-924c-43ee-b907-b84a0fb3bf07");
    expect(content).not.toContain("sk-user-f4HB");
    expect(content).toContain("${CONTEXT7_API_KEY}");
  });

  it("no deben existir claves de Context7 o TestSprite en archivos rastreados por Git", () => {
    const trackedSecretsCheck = () => {
      try {
        const result = execSync('git grep -E "(ctx7sk-[a-zA-Z0-9_-]+|sk-user-[a-zA-Z0-9_-]+)" HEAD', {
          encoding: "utf-8",
          stdio: ["pipe", "pipe", "pipe"],
        });
        return result.trim();
      } catch (err: unknown) {
        return "";
      }
    };

    const leaks = trackedSecretsCheck();
    expect(leaks).toBe("");
  });
});
