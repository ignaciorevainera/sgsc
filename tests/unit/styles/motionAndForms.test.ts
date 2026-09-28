import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("Motion and Form Accessibility (UX-10)", () => {
  it("hall-of-fame animations include motion-reduce:animate-none", () => {
    const file = resolve(process.cwd(), "src/pages/hall-of-fame.astro");
    const content = readFileSync(file, "utf-8");
    const matches = content.match(/animate-bounce motion-reduce:animate-none/g);
    expect(matches?.length).toBeGreaterThanOrEqual(2);
  });

  it("login form has visible labels for email and password", () => {
    const file = resolve(process.cwd(), "src/pages/login.astro");
    const content = readFileSync(file, "utf-8");
    expect(content).not.toMatch(/<label for="email" class="label sr-only">/);
    expect(content).not.toMatch(/<label for="password" class="label sr-only">/);
    expect(content).toMatch(/<label for="email"[^>]*>Correo electrónico<\/label>/);
    expect(content).toMatch(/<label for="password"[^>]*>Contraseña<\/label>/);
  });

  it("global.css does not disable scrollbars globally with scrollbar-width: none", () => {
    const file = resolve(process.cwd(), "src/styles/global.css");
    const content = readFileSync(file, "utf-8");
    expect(content).not.toMatch(/scrollbar-width:\s*none;/);
    expect(content).not.toMatch(/display:\s*none;/);
  });
});
