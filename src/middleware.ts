import { defineMiddleware } from "astro:middleware";
import { createAstroSupabase } from "@/lib/supabase";
import { isSameOrigin } from "@/lib/utils/csrf";

const PROTECTED_PREFIXES = ["/admin"];
const CSRF_PROTECTED_PREFIXES = ["/admin", "/api/", "/login"];
const MUTATION_METHODS = ["POST", "PUT", "PATCH", "DELETE"];

export const onRequest = defineMiddleware(async (context, next) => {
  const path = context.url.pathname;
  const supabase = createAstroSupabase(context);

  context.locals.supabase = supabase;

  const {
    data: { session },
  } = await supabase.auth.getSession();

  context.locals.session = session;
  context.locals.user = session?.user ?? null;

  const isProtectedRoute = PROTECTED_PREFIXES.some((prefix) =>
    path.startsWith(prefix),
  );

  if (isProtectedRoute) {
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

  return next();
});
