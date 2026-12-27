import { defineMiddleware } from "astro:middleware";
import type { APIContext } from "astro";
import { createAstroSupabase } from "@/lib/supabase";
import { isSameOrigin } from "@/lib/utils/csrf";
import {
  applyPrivateNoStore,
  applyPublicEdgeCache,
} from "@/lib/utils/cache";
import { isPrivatePath, normalizePathname } from "@/lib/seo";

const PROTECTED_PREFIXES = ["/admin"];
const CSRF_PROTECTED_PREFIXES = ["/admin", "/api/", "/login"];
const MUTATION_METHODS = ["POST", "PUT", "PATCH", "DELETE"];
const STATIC_EXTENSIONS = /\.(png|jpg|jpeg|gif|webp|svg|ico|css|js|txt|xml|woff|woff2|ttf|map)$/i;

function applyRouteCache(context: APIContext, response: Response): Response {
  const path = context.url.pathname;
  const method = context.request.method;

  if (path.startsWith("/api/")) {
    return response;
  }

  if (method !== "GET" && method !== "HEAD") {
    applyPrivateNoStore(response.headers);
    return response;
  }

  if (isPrivatePath(path) || context.locals.session || response.status >= 400) {
    applyPrivateNoStore(response.headers);
    return response;
  }

  applyPublicEdgeCache(response.headers);
  return response;
}

export const onRequest = defineMiddleware(async (context, next) => {
  const path = context.url.pathname;

  const isStaticAsset =
    path.startsWith("/_astro/") ||
    path.startsWith("/_image") ||
    STATIC_EXTENSIONS.test(path);

  if (path === "/sitemap.xml" || path === "/sitemap.xml/") {
    return context.redirect("/sitemap-index.xml", 301);
  }

  if (isStaticAsset) {
    return next();
  }

  if (path.length > 1 && path.endsWith("/")) {
    const destination = `${normalizePathname(path)}${context.url.search}`;
    return context.redirect(destination, 308);
  }

  const supabase = createAstroSupabase(context);
  context.locals.supabase = supabase;

  const cookieHeader = context.request.headers.get("cookie");
  let session = null;

  if (cookieHeader) {
    const sessionResult = await supabase.auth.getSession();
    session = sessionResult.data.session;
  }

  context.locals.session = session;
  context.locals.user = session?.user ?? null;

  const isProtectedRoute = PROTECTED_PREFIXES.some((prefix) =>
    path.startsWith(prefix),
  );

  if (isProtectedRoute) {
    if (!session) {
      context.locals.session = null;
      context.locals.user = null;
      return context.redirect("/login");
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();

    const isAdmin = user?.app_metadata?.role === "admin";

    if (!user || !isAdmin) {
      context.locals.session = null;
      context.locals.user = null;
      return context.redirect(user ? "/login?error=unauthorized" : "/login");
    }

    context.locals.user = user;
  }

  if (
    MUTATION_METHODS.includes(context.request.method) &&
    CSRF_PROTECTED_PREFIXES.some((prefix) => path.startsWith(prefix))
  ) {
    const secFetchSite = context.request.headers.get("sec-fetch-site");
    if (secFetchSite === "cross-site") {
      return new Response("Forbidden: Cross-Site Request Blocked", { status: 403 });
    }
    if (!isSameOrigin(context.request, context.url.origin)) {
      return new Response("Forbidden: Invalid Origin", { status: 403 });
    }
  }

  const response = await next();
  return applyRouteCache(context, response);
});
