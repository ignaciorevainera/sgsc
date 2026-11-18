import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("Motion and Form Accessibility (UX-10)", () => {
  it("components with animation respect motion-reduce", () => {
    const file = resolve(process.cwd(), "src/components/features/ux/BackToTop.astro");
    const content = readFileSync(file, "utf-8");
    expect(content).toContain("motion-reduce:transition-none");
  });

  it("login form has visible labels for email and password", () => {
    const file = resolve(process.cwd(), "src/pages/login.astro");
    const content = readFileSync(file, "utf-8");
    expect(content).not.toMatch(/<label for="email" class="label sr-only">/);
    expect(content).not.toMatch(/<label for="password" class="label sr-only">/);
    expect(content).toMatch(/<label for="email"[^>]*>Correo electrónico<\/label>/);
    expect(content).toMatch(/<label for="password"[^>]*>Contraseña<\/label>/);
  });

  it("html hides the scrollbar globally without reserving a gutter", () => {
    const file = resolve(process.cwd(), "src/styles/global.css");
    const content = readFileSync(file, "utf-8");
    expect(content).toMatch(/html\s*\{[^}]*scrollbar-width:\s*none/s);
    expect(content).toMatch(/html::-webkit-scrollbar\s*\{[^}]*display:\s*none/s);
  });
});
