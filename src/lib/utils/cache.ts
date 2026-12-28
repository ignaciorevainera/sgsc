import type { AstroGlobal } from "astro";

export type CacheAstroContext = Pick<AstroGlobal, "locals" | "response">;

export const PRIVATE_CACHE_CONTROL =
  "private, no-cache, no-store, must-revalidate";

export function applyEdgeCache(
  astroContext: CacheAstroContext,
  _maxAge = 0,
  sMaxAge = 60,
): void {
  if (astroContext.locals?.session) {
    astroContext.response.headers.set("Cache-Control", PRIVATE_CACHE_CONTROL);
    astroContext.response.headers.delete("CDN-Cache-Control");
    astroContext.response.headers.delete("Vercel-CDN-Cache-Control");
  } else {
    const cacheControl = `public, max-age=0, s-maxage=${sMaxAge}, stale-while-revalidate=300`;
    const cdnControl = `public, s-maxage=${sMaxAge}, stale-while-revalidate=300`;
    astroContext.response.headers.set("Cache-Control", cacheControl);
    astroContext.response.headers.set("CDN-Cache-Control", cdnControl);
    astroContext.response.headers.set("Vercel-CDN-Cache-Control", cdnControl);
  }
}

export function applyPrivateNoStore(headers: Headers): void {
  headers.set("Cache-Control", PRIVATE_CACHE_CONTROL);
  headers.delete("CDN-Cache-Control");
  headers.delete("Vercel-CDN-Cache-Control");
}

export function applyPublicEdgeCache(headers: Headers, sMaxAge = 60): void {
  headers.set(
    "Cache-Control",
    `public, max-age=0, s-maxage=${sMaxAge}, stale-while-revalidate=300`,
  );
  headers.set(
    "CDN-Cache-Control",
    `public, s-maxage=${sMaxAge}, stale-while-revalidate=300`,
  );
  headers.set(
    "Vercel-CDN-Cache-Control",
    `public, s-maxage=${sMaxAge}, stale-while-revalidate=300`,
  );
}
