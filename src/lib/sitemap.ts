import { normalizePathname } from "./seo";

export function shouldIncludeInSitemap(page: string): boolean {
  let pathname = page;
  try {
    pathname = new URL(page).pathname;
  } catch {
    pathname = page;
  }

  const path = normalizePathname(pathname);
  if (path === "/login" || path === "/compare") return false;
  if (path === "/admin" || path.startsWith("/admin/")) return false;
  return true;
}

export function canonicalizeSitemapUrl(url: string): string {
  try {
    const parsed = new URL(url);
    const path = normalizePathname(parsed.pathname);
    parsed.pathname = path;
    if (path === "/") {
      return `${parsed.origin}/`;
    }
    return parsed.toString().replace(/\/$/, "");
  } catch {
    return url;
  }
}
