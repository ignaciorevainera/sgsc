import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("P2 SEO public files and templates", () => {
  it("publishes robots.txt with sitemap and admin disallow", () => {
    const robotsPath = resolve(process.cwd(), "public/robots.txt");
    expect(existsSync(robotsPath)).toBe(true);
    const robots = readFileSync(robotsPath, "utf-8");
    expect(robots).toContain("User-agent: *");
    expect(robots).toContain("Allow: /");
    expect(robots).toContain("Disallow: /admin");
    expect(robots).toContain("Sitemap: https://sgsc.vercel.app/sitemap-index.xml");
  });

  it("redirects /sitemap.xml to the sitemap index", () => {
    const vercel = JSON.parse(readFileSync(resolve(process.cwd(), "vercel.json"), "utf-8"));
    expect(vercel.redirects).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          source: "/sitemap.xml",
          destination: "/sitemap-index.xml",
          permanent: true,
        }),
      ]),
    );

    const middleware = readFileSync(resolve(process.cwd(), "src/middleware.ts"), "utf-8");
    expect(middleware).toContain("/sitemap.xml");
    expect(middleware).toContain("/sitemap-index.xml");
  });

  it("omits canonical and keeps noindex on 404 and 500", () => {
    const notFound = readFileSync(resolve(process.cwd(), "src/pages/404.astro"), "utf-8");
    const serverError = readFileSync(resolve(process.cwd(), "src/pages/500.astro"), "utf-8");
    expect(notFound).toContain("canonical={false}");
    expect(notFound).toContain('robots="noindex, follow"');
    expect(serverError).toContain("canonical={false}");
    expect(serverError).toContain('robots="noindex, nofollow"');
  });

  it("links /awards from the main navigation", () => {
    const header = readFileSync(resolve(process.cwd(), "src/components/global/Header.astro"), "utf-8");
    expect(header).toContain('{ href: "/awards", label: "Premios" }');
  });

  it("removes mismatched aria-label from player list cards", () => {
    const card = readFileSync(
      resolve(process.cwd(), "src/components/players/PlayerFutCard.astro"),
      "utf-8",
    );
    expect(card).not.toContain("Ver perfil de");
    expect(card).toContain("Ver perfil");
  });
});
