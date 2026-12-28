import { describe, expect, it } from "vitest";
import {
  canonicalUrl,
  getPageDescription,
  normalizePathname,
  playerBadgesDescription,
  playerProfileDescription,
  shouldNoIndex,
} from "../../../src/lib/seo";
import {
  canonicalizeSitemapUrl,
  shouldIncludeInSitemap,
} from "../../../src/lib/sitemap";
import { buildBreadcrumbJsonLd, buildHomeJsonLd } from "../../../src/lib/jsonld";
import { buildBreadcrumbs } from "../../../src/lib/ux/breadcrumbs";

describe("SEO helpers", () => {
  it("normalizes trailing slashes except for home", () => {
    expect(normalizePathname("/ranking/")).toBe("/ranking");
    expect(normalizePathname("/")).toBe("/");
    expect(normalizePathname("/players/abc/")).toBe("/players/abc");
  });

  it("builds canonical URLs without trailing slash", () => {
    expect(canonicalUrl("/ranking/", "https://sgsc.vercel.app", "https://example.com").href).toBe(
      "https://sgsc.vercel.app/ranking",
    );
    expect(canonicalUrl("/", "https://sgsc.vercel.app", "https://example.com").href).toBe(
      "https://sgsc.vercel.app/",
    );
  });

  it("returns unique descriptions per public template", () => {
    const ranking = getPageDescription("/ranking");
    const matches = getPageDescription("/matches");
    const home = getPageDescription("/");
    expect(ranking).not.toBe(matches);
    expect(home).not.toBe(ranking);
    expect(getPageDescription("/ranking/")).toBe(ranking);
  });

  it("builds dynamic player descriptions from stats", () => {
    expect(
      playerProfileDescription({
        nickname: "Lauti",
        points: 18,
        matches_played: 12,
        wins: 7,
        win_pct: 58,
      }),
    ).toBe("Lauti — 18 puntos, 12 partidos, 7 victorias. Efectividad: 58%.");
    expect(playerBadgesDescription("Lauti", 3)).toContain("Lauti");
  });

  it("marks login and admin as noindex", () => {
    expect(shouldNoIndex("/login")).toBe(true);
    expect(shouldNoIndex("/admin/matches")).toBe(true);
    expect(shouldNoIndex("/ranking")).toBe(false);
  });
});

describe("sitemap filters", () => {
  it("excludes admin, login and compare", () => {
    expect(shouldIncludeInSitemap("https://sgsc.vercel.app/admin")).toBe(false);
    expect(shouldIncludeInSitemap("https://sgsc.vercel.app/admin/players/")).toBe(false);
    expect(shouldIncludeInSitemap("https://sgsc.vercel.app/login/")).toBe(false);
    expect(shouldIncludeInSitemap("https://sgsc.vercel.app/compare")).toBe(false);
    expect(shouldIncludeInSitemap("https://sgsc.vercel.app/ranking/")).toBe(true);
  });

  it("canonicalizes sitemap URLs without trailing slash", () => {
    expect(canonicalizeSitemapUrl("https://sgsc.vercel.app/ranking/")).toBe(
      "https://sgsc.vercel.app/ranking",
    );
    expect(canonicalizeSitemapUrl("https://sgsc.vercel.app/")).toBe(
      "https://sgsc.vercel.app/",
    );
  });
});

describe("JSON-LD builders", () => {
  it("emits WebSite and SportsOrganization on the homepage graph", () => {
    const data = buildHomeJsonLd("https://sgsc.vercel.app");
    const types = data["@graph"].map((node) => node["@type"]);
    expect(types).toContain("WebSite");
    expect(JSON.stringify(data)).toContain("SportsOrganization");
    expect(JSON.stringify(data)).toContain("SportsTeam");
  });

  it("emits BreadcrumbList items for player profiles", () => {
    const crumbs = buildBreadcrumbs("/players/abc-123", "Lauti");
    const data = buildBreadcrumbJsonLd(crumbs, "/players/abc-123", "https://sgsc.vercel.app");
    expect(data["@type"]).toBe("BreadcrumbList");
    expect(data.itemListElement).toHaveLength(3);
    expect(data.itemListElement[2].name).toBe("Lauti");
  });
});
