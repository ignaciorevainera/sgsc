import { SITE_NAME, SITE_URL, normalizePathname } from "@/lib/seo";
import type { BreadcrumbItem } from "@/lib/ux/breadcrumbs";

const TEAM_NAME = "Solo Gente Súper Comprometida F.C.";

export function buildHomeJsonLd(siteUrl = SITE_URL) {
  const origin = siteUrl.replace(/\/$/, "");
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${origin}/#website`,
        name: SITE_NAME,
        alternateName: TEAM_NAME,
        url: origin,
        inLanguage: "es-AR",
        description:
          "Resultados, estadísticas y ranking del Solo Gente Súper Comprometida Fútbol Club.",
        publisher: { "@id": `${origin}/#organization` },
      },
      {
        "@type": ["SportsOrganization", "SportsTeam"],
        "@id": `${origin}/#organization`,
        name: TEAM_NAME,
        alternateName: SITE_NAME,
        url: origin,
        sport: "https://en.wikipedia.org/wiki/Association_football",
      },
    ],
  };
}

export function buildBreadcrumbJsonLd(
  items: BreadcrumbItem[],
  pathname: string,
  siteUrl = SITE_URL,
) {
  const origin = siteUrl.replace(/\/$/, "");
  const currentPath = normalizePathname(pathname);

  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => {
      const isLast = index === items.length - 1;
      const path = item.href ?? (isLast ? currentPath : undefined);
      const entry: Record<string, unknown> = {
        "@type": "ListItem",
        position: index + 1,
        name: item.label,
      };
      if (path) {
        entry.item = path === "/" ? `${origin}/` : `${origin}${normalizePathname(path)}`;
      }
      return entry;
    }),
  };
}
