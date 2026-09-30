import type { AstroGlobal } from "astro";

export type CacheAstroContext = Pick<AstroGlobal, "locals" | "response">;

export function applyEdgeCache(
  astroContext: CacheAstroContext,
  maxAge = 30,
  sMaxAge = 60
): void {
  if (astroContext.locals?.session) {
    astroContext.response.headers.set(
      "Cache-Control",
      "private, no-cache, no-store, must-revalidate"
    );
  } else {
    astroContext.response.headers.set(
      "Cache-Control",
      `public, max-age=${maxAge}, s-maxage=${sMaxAge}, stale-while-revalidate=120`
    );
    astroContext.response.headers.append("Vary", "Cookie");
  }
}
