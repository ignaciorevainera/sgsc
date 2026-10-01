import { createServerClient, parseCookieHeader } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "../types/database.types";

const supabaseUrl = import.meta.env.SUPABASE_URL;
const supabaseAnonKey = import.meta.env.SUPABASE_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error("[Config Error] SUPABASE_URL y SUPABASE_KEY son requeridas.");
}

// Esta función crea el cliente dependiendo de si estamos en el servidor o el navegador
export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey);

// Función especial para usar DENTRO de los archivos .astro (Server Side)
export const createAstroSupabase = (context: any) => {
  return createServerClient<Database>(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return parseCookieHeader(
          context.request.headers.get("Cookie") ?? "",
        ).filter(
          (cookie): cookie is { name: string; value: string } =>
            cookie.value !== undefined,
        );
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => {
          context.cookies.set(name, value, options);
        });
      },
    },
  });
};

export function unwrapRelation<T>(val: T | T[] | null | undefined): T | null {
  if (val === null || val === undefined) return null;
  return Array.isArray(val) ? (val[0] ?? null) : val;
}
