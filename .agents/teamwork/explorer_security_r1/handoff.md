# Informe de Auditoría de Seguridad y Control de Acceso (R1) — SGSC

**Fecha**: 2026-09-25T22:55:00Z  
**Auditor**: Security Explorer (`explorer_security_r1`)  
**Proyecto**: SGSC (Astro 6 / Supabase / Vercel)  
**Modalidad**: Read-Only / Auditoría Estática e Infraestructura de Acceso  

---

## Resumen Ejecutivo de Postura de Seguridad

Se realizó una auditoría exhaustiva e integral del proyecto SGSC sobre las seis áreas clave: configuración de Supabase SSR y clientes, gestión de variables de entorno y secretos, middleware y control de acceso a `/admin/*`, protecciones CSRF, políticas RLS y funciones RPC en Postgres, y manejo de errores con vectores de fuga de información.

La arquitectura general del proyecto implementa buenas prácticas modernas en varios frentes: uso de Zod para validación estricta de formularios administrativos (`src/lib/schemas/adminSchemas.ts`), separación de capas SSR con `@supabase/ssr`, cabeceras básicas de seguridad (`X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`), verificación de origen CSRF en mutaciones administrativas y vistas de base de datos protegidas con `security_invoker=on` en producción.

No obstante, se han identificado **13 hallazgos de seguridad** prioritarios, destacándose:
1. **[CRÍTICA] Exposición pública de función `SECURITY DEFINER`**: `create_complete_match` en el esquema `public` tiene privilegios de ejecución concedidos al rol `anon` y `PUBLIC`, lo que permite a cualquier usuario no autenticado en Internet inyectar partidos y alineaciones directamente a la base de datos de producción a través de la API REST de Supabase, evadiendo completamente el middleware y la autenticación de la aplicación web.
2. **[ALTA] Shared Cache Poisoning en CDN Vercel**: Todas las páginas públicas configuran cabeceras `Cache-Control: public, s-maxage=300` mientras que el layout principal renderiza el componente `Header.astro`, el cual contiene lógica condicional dependiente de sesión (`Astro.locals.session`). Al no incluir la cabecera `Vary: Cookie`, cuando un administrador navega el sitio público, el CDN de Vercel almacena en caché la versión con el menú administrativo ("Panel de Control", "Nuevo Partido", etc.) y se la sirve a usuarios anónimos subsiguientes.
3. **[ALTA] Ausencia de control de roles (RBAC) en Middleware y RLS**: Cualquier usuario con credenciales válidas en Supabase Auth obtiene el rol Postgres `authenticated`. El middleware únicamente valida que exista un usuario (`!user`), y las políticas RLS en `players`, `matches` y `match_players` verifican `auth.role() = 'authenticated'`, otorgando privilegios administrativos totales a cualquier usuario autenticado sin discriminar por rol.
4. **[ALTA] Claves de API presentes en el historial de Git**: Se detectaron claves activas de servicios externos (`TestSprite`, `Context7`) en commits anteriores de `opencode.jsonc`.

---

## 1. Matriz de Hallazgos Clasificados

| ID | Categoría | Severidad | Archivo / Componente | Líneas | Título Resumido |
|---|---|---|---|---|---|
| **SEC-01** | Base de Datos / RPC | **Crítica** | Postgres / `create_complete_match` | `src/types/database.types.ts:289-299` | `public.create_complete_match` `SECURITY DEFINER` ejecutable por rol `anon` (Bypass total de Auth) |
| **SEC-02** | SSR & HTTP Caching | **Alta** | `src/components/shared/Header.astro` & Páginas públicas | `Header.astro:5-6`, `index.astro:2-5` | Shared Cache Poisoning en Vercel CDN por `Cache-Control: public` con UI de sesión sin `Vary: Cookie` |
| **SEC-03** | Control de Acceso & RBAC | **Alta** | `src/middleware.ts` & Postgres RLS | `middleware.ts:23-35`, `pg_policies` | Falta de autorización por roles (RBAC); cualquier cuenta autenticada tiene acceso admin irrestricto |
| **SEC-04** | Secret Exposure | **Alta** | `opencode.jsonc` & Historial Git | `opencode.jsonc:19-21`, commits `6ddcb74`, `2746897` | Claves API en texto plano presentes en configuración local e historial de Git |
| **SEC-05** | Supabase SSR / Sesión | **Media** | `src/lib/supabase.ts` | `supabase.ts:12-29`, `middleware.ts:10` | Doble instanciación de cliente SSR por petición y lectura de cookies obsoletas en páginas `.astro` |
| **SEC-06** | Configuración / Env | **Media** | `src/lib/supabase.ts` | `supabase.ts:5-6` | Ausencia de validación de presencia/tipo de variables de entorno críticas en runtime |
| **SEC-07** | CSRF & Endpoints | **Media** | `src/middleware.ts` | `middleware.ts:6, 38` | Exclusión de `/login` en protección CSRF y limitación exclusiva al método `POST` |
| **SEC-08** | Autenticación | **Media** | `src/pages/login.astro` | `login.astro:17-36` | Ausencia de Rate Limiting en endpoint de login y protección de contraseñas filtradas desactivada |
| **SEC-09** | Inyección / XSS | **Media** | `src/pages/players/[id].astro` | `players/[id].astro:412, 423` | Posible Stored XSS en script JSON-LD por falta de sanitización de caracteres de cierre `<` |
| **SEC-10** | Fuga de Información | **Baja** | `src/pages/api/*` | `health.ts:17`, `players.ts:24`, `search.ts:27` | Filtración de mensajes de error internos de base de datos (`error.message`) a clientes de la API |
| **SEC-11** | Cabeceras de Seguridad | **Baja** | `vercel.json` | `vercel.json:22-45` | Ausencia de cabeceras `Content-Security-Policy` (CSP) y `Strict-Transport-Security` (HSTS) |
| **SEC-12** | Migraciones & DDL | **Baja** | `supabase/migrations/` | `20260822231446_create_stats_views_20260820.sql:2,57,134` | Vistas en archivo de migración sin cláusula explícita `WITH (security_invoker = true)` |
| **SEC-13** | Integridad de Datos | **Baja** | `src/pages/admin/matches/edit/[id].astro` | `matches/edit/[id].astro:104-167` | Edición de partidos no atómica (UPDATE + DELETE + INSERT en cliente) con riesgo de desincronización |

---

## 2. Deep-Dive de Hallazgos y Fichas Técnicas

### SEC-01 — `public.create_complete_match` `SECURITY DEFINER` ejecutable por `anon`
- **Ubicación Verificada**:
  - Función de base de datos Postgres: `public.create_complete_match`
  - Referencia TypeScript: `src/types/database.types.ts:289-299`
  - Llamada en frontend: `src/pages/admin/matches/create.astro:61-67`
  - Alerta Supabase Security Advisor: Linter rule `0028_anon_security_definer_function_executable`
- **Observación Directa**:
  La consulta a `pg_proc` y `information_schema.routine_privileges` arroja:
  ```sql
  CREATE OR REPLACE FUNCTION public.create_complete_match(
    p_date date, p_field_id uuid, p_result text, p_light_players uuid[], p_dark_players uuid[]
  ) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
  ```
  Permisos concedidos:
  `[{"grantee":"PUBLIC","privilege_type":"EXECUTE"},{"grantee":"anon","privilege_type":"EXECUTE"},{"grantee":"authenticated","privilege_type":"EXECUTE"}]`
- **Cadena Lógica**:
  1. La función fue marcada con `SECURITY DEFINER`, ejecutándose con privilegios del superusuario Postgres y saltándose el RLS.
  2. Al crearse en el esquema `public`, Postgres concede `EXECUTE` al pseudorol `PUBLIC` por defecto.
  3. En Supabase, `anon` hereda de `PUBLIC`, exponiendo la función directamente en `/rest/v1/rpc/create_complete_match`.
  4. La función carece internamente de comprobación `IF auth.uid() IS NULL THEN ...`.
  5. En consecuencia, un atacante no autenticado puede enviar una petición POST a la API REST de Supabase usando únicamente la clave anon pública e insertar partidos y convocatorias falsas.
- **Remediación Técnica Recomendada**:
  Ejecutar la siguiente migración SQL para revocar permisos públicos e imponer control de autorización:
  ```sql
  -- 1. Revocar ejecución pública y anónima
  REVOKE EXECUTE ON FUNCTION public.create_complete_match(date, uuid, text, uuid[], uuid[]) FROM PUBLIC, anon;
  GRANT EXECUTE ON FUNCTION public.create_complete_match(date, uuid, text, uuid[], uuid[]) TO authenticated;

  -- 2. Modificar función para verificar rol o cambiar a SECURITY INVOKER
  CREATE OR REPLACE FUNCTION public.create_complete_match(
    p_date date,
    p_field_id uuid,
    p_result text,
    p_light_players uuid[],
    p_dark_players uuid[]
  )
  RETURNS uuid
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO 'public'
  AS $$
  DECLARE
    new_match_id uuid;
    player_id uuid;
  BEGIN
    -- Validar autenticación explícita
    IF auth.uid() IS NULL THEN
      RAISE EXCEPTION 'Acceso no autorizado: se requiere autenticación.' USING ERRCODE = '42501';
    END IF;

    -- Validar rol de administrador si aplica RBAC
    IF coalesce((auth.jwt() -> 'app_metadata' ->> 'role'), '') <> 'admin' THEN
      RAISE EXCEPTION 'Permiso denegado: solo administradores pueden registrar partidos.' USING ERRCODE = '42501';
    END IF;

    INSERT INTO matches (date, field_id, result)
    VALUES (p_date, p_field_id, p_result)
    RETURNING id INTO new_match_id;

    IF array_length(p_light_players, 1) > 0 THEN
      FOREACH player_id IN ARRAY p_light_players LOOP
        INSERT INTO match_players (match_id, player_id, team)
        VALUES (new_match_id, player_id, 'light');
      END LOOP;
    END IF;

    IF array_length(p_dark_players, 1) > 0 THEN
      FOREACH player_id IN ARRAY p_dark_players LOOP
        INSERT INTO match_players (match_id, player_id, team)
        VALUES (new_match_id, player_id, 'dark');
      END LOOP;
    END IF;

    RETURN new_match_id;
  END;
  $$;
  ```

---

### SEC-02 — Shared Cache Poisoning en CDN por `Cache-Control: public` con UI Personalizada
- **Ubicación Verificada**:
  - `src/components/shared/Header.astro:5-6, 160-252`
  - `src/pages/index.astro:2-5`
  - `src/pages/ranking.astro:3-6`
  - `src/pages/matches.astro:3-6`
  - `src/pages/players/index.astro:4-7`
  - `src/pages/players/[id].astro:2`
- **Observación Directa**:
  En `Header.astro`:
  ```astro
  const session = Astro.locals.session;
  const isLoggedIn = !!session;
  ...
  {isLoggedIn ? (
    <!-- Renderiza dropdown con: Panel de Control, Nuevo Partido, Gestionar Plantel, Cerrar Sesión -->
  ) : (
    <!-- Renderiza botón de Login (/login) -->
  )}
  ```
  En `src/pages/index.astro`:
  ```typescript
  Astro.response.headers.set(
    "Cache-Control",
    "public, max-age=60, s-maxage=300, stale-while-revalidate=600"
  );
  ```
  No existe ninguna cabecera `Vary: Cookie` en la respuesta.
- **Cadena Lógica**:
  1. Si un administrador con sesión activa visita `/` o cualquier página pública, Astro genera el HTML con `isLoggedIn === true`.
  2. La respuesta incluye la directiva `Cache-Control: public, s-maxage=300`.
  3. Los servidores Edge de Vercel almacenan la respuesta en el caché compartido para esa ruta durante 5 minutos.
  4. Al no haber `Vary: Cookie`, el CDN entrega ese mismo contenido a cualquier usuario no autenticado posterior.
  5. El usuario anónimo visualiza el encabezado del administrador, con accesos directos al panel y opciones de cierre de sesión.
- **Remediación Técnica Recomendada**:
  - Opción A (Recomendada): En páginas públicas cacheadas en CDN, omitir la condición de sesión en el SSR del `Header.astro` y verificar la sesión del lado del cliente (`client:idle` o script de comprobación), O alternativamente:
  - Opción B: Si el usuario tiene sesión (`Astro.locals.session`), forzar `Cache-Control: private, no-cache`. En caso de usuario anónimo, configurar `Cache-Control: public` y agregar `Vary: Cookie`:
    ```typescript
    // Helper de caché compartido seguro
    export function setPublicCache(Astro: any, maxAge = 60, sMaxAge = 300) {
      if (Astro.locals.session) {
        Astro.response.headers.set("Cache-Control", "private, no-cache, no-store, must-revalidate");
      } else {
        Astro.response.headers.set(
          "Cache-Control",
          `public, max-age=${maxAge}, s-maxage=${sMaxAge}, stale-while-revalidate=600`
        );
        Astro.response.headers.append("Vary", "Cookie");
      }
    }
    ```

---

### SEC-03 — Falta de Autorización RBAC en Middleware y Políticas RLS Postgres
- **Ubicación Verificada**:
  - `src/middleware.ts:23-35`
  - Postgres RLS en tablas `players`, `matches`, `match_players` (`pg_policies`)
- **Observación Directa**:
  En `src/middleware.ts`:
  ```typescript
  if (isProtectedRoute) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      context.locals.session = null;
      context.locals.user = null;
      return context.redirect("/login");
    }
    context.locals.user = user;
  }
  ```
  En `pg_policies`:
  - `players`: `Admins pueden modificar players` -> `qual: (auth.role() = 'authenticated')`
  - `match_players`: `Admins pueden modificar match_players` -> `qual: (auth.role() = 'authenticated')`
  - `matches`: `Admins pueden modificar matches` -> `qual: (auth.role() = 'authenticated')`
- **Cadena Lógica**:
  1. En Supabase Auth, cualquier usuario registrado recibe el rol Postgres `authenticated`.
  2. Ni el middleware ni las políticas RLS verifican un claim específico de rol ni el email del usuario.
  3. Si un usuario no autorizado crea una cuenta (por ejemplo, si el autoregistro está activo en Supabase), al iniciar sesión tiene acceso total a `/admin/*` y permisos DML en todas las tablas.
- **Remediación Técnica Recomendada**:
  1. Configurar en `auth.users` un claim seguro en `app_metadata` (ej: `{ "role": "admin" }`).
  2. En `src/middleware.ts`:
     ```typescript
     if (isProtectedRoute) {
       const { data: { user } } = await supabase.auth.getUser();
       const isAdmin = user?.app_metadata?.role === "admin";
       if (!user || !isAdmin) {
         context.locals.session = null;
         context.locals.user = null;
         return context.redirect("/login?error=unauthorized");
       }
       context.locals.user = user;
     }
     ```
  3. En Postgres RLS:
     ```sql
     DROP POLICY IF EXISTS "Admins pueden modificar players" ON public.players;
     CREATE POLICY "Solo admins pueden modificar players" ON public.players
       FOR ALL
       TO authenticated
       USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
       WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
     ```

---

### SEC-04 — Claves de API / Secretos Expuestos en Historial de Git (`opencode.jsonc`)
- **Ubicación Verificada**:
  - `opencode.jsonc:19-21` (archivo local en working tree)
  - Commits `6ddcb74` y `2746897` en el historial de Git
  - Regla `.gitignore:35`
- **Observación Directa**:
  En el historial del repositorio:
  - Commit `6ddcb74`:
    `"API_KEY": "sk-user-f4HB6ixTM8Jwr8HlR6yXe9nUSm_HX_e6_IVJ3uqCdaMq4ckKyNMLe7yocKiuteq2OgvbhcypXgGytPbH2rZ5jtuzu06Z51nMLFl8n7I3oqQtKcYSWBvGizGMWalJ-5dhEq8"` (TestSprite user API key)
    `"--api-key", "ctx7sk-5480ef2e-924c-43ee-b907-b84a0fb3bf07"` (Context7 API key)
  Aunque `opencode.jsonc` fue agregado a `.gitignore`, las claves permanecen en el árbol de commits.
- **Cadena Lógica**:
  1. El archivo `opencode.jsonc` fue commiteado previamente con credenciales reales.
  2. Aunque fue eliminado en commits posteriores, el historial de Git es inmutable y accesible mediante `git log -S` o clonación.
- **Remediación Técnica Recomendada**:
  1. Revocar y regenerar inmediatamente las claves de TestSprite y Context7 desde sus paneles respectivos.
  2. Configurar `opencode.jsonc` para leer variables de entorno en lugar de valores hardcodeados.
  3. Ejecutar purga de historial con `git-filter-repo` si el repositorio se comparte o publica:
     `git filter-repo --invert-paths --path opencode.jsonc`

---

### SEC-05 — Desincronización de Sesión y Token Refresh Stale en SSR de Astro
- **Ubicación Verificada**:
  - `src/lib/supabase.ts:12-29`
  - `src/middleware.ts:10`
  - `src/pages/admin/index.astro:9`, `src/pages/admin/matches/create.astro:13`, `src/pages/admin/players/create.astro:13`, etc.
- **Observación Directa**:
  En `src/lib/supabase.ts`:
  ```typescript
  export const createAstroSupabase = (context: any) => {
    return createServerClient<Database>(supabaseUrl, supabaseAnonKey, {
      cookies: {
        getAll() {
          return parseCookieHeader(context.request.headers.get("Cookie") ?? "").filter(...);
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            context.cookies.set(name, value, options);
          });
        },
      },
    });
  };
  ```
- **Cadena Lógica**:
  1. En cada petición administrativa, `middleware.ts` invoca `createAstroSupabase(context)`. Si el token expiró, `@supabase/ssr` refresca la sesión y actualiza la cookie a través de `context.cookies.set(...)`.
  2. Posteriormente, el frontmatter de la página `.astro` ejecuta nuevamente `createAstroSupabase(Astro)`.
  3. La nueva instancia vuelve a leer `context.request.headers.get("Cookie")`, que corresponde a la cabecera original de la petición del cliente y contiene el token **anterior** (expirado).
  4. La página consulta a Supabase con un token inválido o desactualizado, provocando errores 401 intermitentes.
- **Remediación Técnica Recomendada**:
  Instanciar el cliente una sola vez en el middleware y almacenarlo en `context.locals.supabase`:
  ```typescript
  // src/middleware.ts
  const supabase = createAstroSupabase(context);
  context.locals.supabase = supabase;
  ```
  ```typescript
  // src/env.d.ts
  declare namespace App {
    interface Locals {
      supabase: import("@supabase/supabase-js").SupabaseClient<import("./types/database.types").Database>;
      session: import("@supabase/supabase-js").Session | null;
      user: import("@supabase/supabase-js").User | null;
    }
  }
  ```
  En las páginas: `const { supabase } = Astro.locals;` en lugar de `createAstroSupabase(Astro)`.

---

### SEC-06 — Ausencia de Validación de Variables de Entorno en Runtime
- **Ubicación Verificada**:
  - `src/lib/supabase.ts:5-6`
- **Observación Directa**:
  ```typescript
  const supabaseUrl = import.meta.env.SUPABASE_URL;
  const supabaseAnonKey = import.meta.env.SUPABASE_KEY;
  export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey);
  ```
- **Cadena Lógica**:
  Si una de estas variables falta en Vercel o en el entorno local, `createClient` y `createServerClient` reciben `undefined`, provocando errores silenciosos o comportamientos impredecibles durante el arranque o en las primeras consultas.
- **Remediación Técnica Recomendada**:
  Implementar validación explícita con excepción inmediata (Fail-Fast):
  ```typescript
  const supabaseUrl = import.meta.env.SUPABASE_URL;
  const supabaseAnonKey = import.meta.env.SUPABASE_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error("Variables de entorno SUPABASE_URL y SUPABASE_KEY son obligatorias.");
  }
  ```

---

### SEC-07 — Protección CSRF Incompleta (Exclusión de `/login`, Solo Método `POST`)
- **Ubicación Verificada**:
  - `src/middleware.ts:6, 37-44`
  - `src/lib/utils/csrf.ts:1-21`
  - `src/pages/login.astro:17-36`
- **Observación Directa**:
  En `src/middleware.ts`:
  ```typescript
  const CSRF_PROTECTED_PREFIXES = ["/admin", "/api/auth/signout"];
  ...
  if (
    context.request.method === "POST" &&
    CSRF_PROTECTED_PREFIXES.some((prefix) => path.startsWith(prefix))
  ) {
    if (!isSameOrigin(context.request, context.url.origin)) {
      return new Response("Forbidden", { status: 403 });
    }
  }
  ```
- **Cadena Lógica**:
  1. La ruta `/login` procesa formularios POST pero no está en `CSRF_PROTECTED_PREFIXES`. Es vulnerable a Login CSRF.
  2. La validación solo comprueba `method === "POST"`. Si un endpoint acepta `DELETE`, `PUT` o `PATCH`, queda desprotegido.
  3. No se verifica la cabecera del navegador `Sec-Fetch-Site: same-origin`.
- **Remediación Técnica Recomendada**:
  Actualizar `src/middleware.ts`:
  ```typescript
  const CSRF_PROTECTED_PREFIXES = ["/admin", "/api/", "/login"];
  const MUTATION_METHODS = ["POST", "PUT", "PATCH", "DELETE"];

  if (
    MUTATION_METHODS.includes(context.request.method) &&
    CSRF_PROTECTED_PREFIXES.some((prefix) => path.startsWith(prefix))
  ) {
    const secFetchSite = context.request.headers.get("sec-fetch-site");
    if (secFetchSite && secFetchSite === "cross-site") {
      return new Response("Forbidden: Cross-Site Request Blocked", { status: 403 });
    }
    if (!isSameOrigin(context.request, context.url.origin)) {
      return new Response("Forbidden", { status: 403 });
    }
  }
  ```

---

### SEC-08 — Ausencia de Rate Limiting en `/login` y Protección de Contraseñas
- **Ubicación Verificada**:
  - `src/pages/login.astro:17-36`
  - Supabase Advisor: `auth_leaked_password_protection`
- **Observación Directa**:
  El formulario de login procesa `supabase.auth.signInWithPassword` sin límite de intentos por IP o cuenta. En los advisors de seguridad de Supabase se indica que la protección contra contraseñas vulneradas de HaveIBeenPwned está desactivada.
- **Cadena Lógica**:
  Un atacante puede ejecutar scripts automatizados para probar listas de contraseñas contra la cuenta de administración sin restricciones de tiempo ni bloqueos por IP.
- **Remediación Técnica Recomendada**:
  1. Habilitar "Leaked Password Protection" en el panel de Supabase Auth.
  2. Implementar control de tasa (ej. Vercel Edge Middleware con Upstash Redis o contador en memoria para desarrollo) limitando a un máximo de 5 intentos fallidos por minuto por IP en `/login`.

---

### SEC-09 — Potencial Stored XSS en JSON-LD de `players/[id].astro`
- **Ubicación Verificada**:
  - `src/pages/players/[id].astro:412, 423`
- **Observación Directa**:
  ```astro
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: player.nickname,
    ...
  };
  ---
  <script is:inline type="application/ld+json" set:html={JSON.stringify(jsonLd)} />
  ```
- **Cadena Lógica**:
  En HTML, cualquier coincidencia con `</script>` dentro de un bloque script cierra inmediatamente la etiqueta, sin importar comillas JSON. Si `player.nickname` contiene `</script><script>alert(1)</script>`, se ejecuta código JavaScript arbitrario en el navegador.
- **Remediación Técnica Recomendada**:
  Sanitizar el string JSON reemplazando `<` por su escape Unicode `\u003c`:
  ```typescript
  const safeJsonLd = JSON.stringify(jsonLd).replace(/</g, "\\u003c");
  ```
  `<script is:inline type="application/ld+json" set:html={safeJsonLd} />`

---

### SEC-10 — Fuga de Mensajes de Error Internos de Base de Datos en APIs
- **Ubicación Verificada**:
  - `src/pages/api/health.ts:17`
  - `src/pages/api/players.ts:24`
  - `src/pages/api/search.ts:27-30`
  - `src/pages/admin/players/create.astro:56`
- **Observación Directa**:
  En `src/pages/api/players.ts`:
  ```typescript
  if (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }
  ```
- **Cadena Lógica**:
  El objeto `error.message` devuelto por PostgREST contiene detalles técnicos de Postgres (nombres de tablas, columnas o violaciones de constraints). Al retornarlo al cliente en respuestas 500, se expone información interna de la base de datos.
- **Remediación Técnica Recomendada**:
  Registrar `error.message` en consola del servidor (`console.error`) y responder al cliente con un mensaje genérico:
  ```typescript
  if (error) {
    console.error("[API players] DB error:", error);
    return new Response(JSON.stringify({ error: "Error interno del servidor" }), { status: 500 });
  }
  ```

---

### SEC-11 — Ausencia de Cabeceras `Content-Security-Policy` y `Strict-Transport-Security` en `vercel.json`
- **Ubicación Verificada**:
  - `vercel.json:22-45`
- **Observación Directa**:
  `vercel.json` define `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` y `Cross-Origin-Opener-Policy`, pero omite `Content-Security-Policy` y `Strict-Transport-Security`.
- **Remediación Técnica Recomendada**:
  Añadir a `vercel.json`:
  ```json
  {
    "key": "Strict-Transport-Security",
    "value": "max-age=63072000; includeSubDomains; preload"
  },
  {
    "key": "Content-Security-Policy",
    "value": "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' data:; connect-src 'self' https://*.supabase.co https://vitals.vercel-insights.com;"
  }
  ```

---

### SEC-12 — Vistas en Migración SQL Sin Cláusula Explícita `WITH (security_invoker = true)`
- **Ubicación Verificada**:
  - `supabase/migrations/20260822231446_create_stats_views_20260820.sql:2, 57, 134`
- **Observación Directa**:
  Las vistas se crean como `create or replace view view_player_streaks as ...` sin especificar la opción `WITH (security_invoker = true)`.
  En la base de datos live se encuentra activo, pero el archivo de migración en el repositorio no lo refleja.
- **Remediación Técnica Recomendada**:
  Actualizar las declaraciones en el archivo de migración:
  ```sql
  CREATE OR REPLACE VIEW view_player_streaks
  WITH (security_invoker = true) AS
  ...
  ```

---

### SEC-13 — Falta de Transaccionalidad / RPC Atómico en Edición de Partidos
- **Ubicación Verificada**:
  - `src/pages/admin/matches/edit/[id].astro:104-167`
- **Observación Directa**:
  Para editar un partido, el código ejecuta consecutivamente:
  1. `supabase.from("matches").update(...)`
  2. `supabase.from("match_players").delete().eq("match_id", id)`
  3. `supabase.from("match_players").insert(newPlayers)`
  Se implementa un "rollback de mejor esfuerzo" en el cliente si el INSERT falla.
- **Cadena Lógica**:
  Si la conexión de red o el servidor fallan tras el DELETE, el rollback en el cliente no se ejecuta, dejando el partido huérfano sin jugadores ni registros estadísticos.
- **Remediación Técnica Recomendada**:
  Crear una función RPC `update_complete_match` que ejecute el UPDATE, DELETE e INSERT dentro de una única transacción atómica en Postgres.

---

## 3. Caveats (Límites de la Investigación)

1. **Entorno de Producción Vercel**: Se verificaron los archivos de configuración estáticos (`vercel.json`, `astro.config.mjs`). No se auditaron configuraciones de Vercel Firewall ni WAF directamente en la consola web de Vercel.
2. **Historial de Git Local**: La auditoría de secretos verificó el repositorio Git clonado localmente; si existen ramas remotas archivadas en GitHub/GitLab, deben ser inspeccionadas con herramientas dedicadas (ej. TruffleHog).
3. **Modo Read-Only**: Ninguno de los hallazgos fue remediado directamente en código ni en base de datos en esta fase, respetando estrictamente la restricción de solo lectura.

---

## 4. Conclusión

El proyecto SGSC cuenta con una base arquitectónica sólida y componentes defensivos bien orientados (Zod, Vite, DaisyUI 5, Tailwind 4, `@supabase/ssr`). Sin embargo, existen dos vectores de riesgo críticos que deben mitigarse de forma inmediata antes de poner en producción o promocionar el sitio:
1. **La revocación del permiso `EXECUTE` al rol `anon` en `create_complete_match`**: Este vector permite a cualquier persona con la anon key inyectar partidos en la base de datos saltándose toda la seguridad de la aplicación.
2. **La corrección del comportamiento de caché en Vercel CDN**: El uso de `Cache-Control: public` en páginas que renderizan el estado de sesión del administrador genera una fuga de contexto administrativo hacia usuarios públicos.

El resto de los hallazgos (RBAC, secretos en historial, CSRF en login, manejo de errores de base de datos) constituyen mejoras de robustez y defensa en profundidad que elevarán el nivel de seguridad del sistema al estándar de producción corporativo.

---

## 5. Método de Verificación Independiente

Para verificar de forma autónoma los hallazgos documentados:

1. **Verificar permisos de `create_complete_match` en Postgres**:
   ```sql
   SELECT grantee, privilege_type 
   FROM information_schema.routine_privileges 
   WHERE routine_schema = 'public' AND routine_name = 'create_complete_match';
   ```
   *Condición de falla/vulnerabilidad*: `grantee = 'anon'` o `grantee = 'PUBLIC'`.

2. **Verificar secretos en el historial de Git**:
   ```bash
   git log -S "ctx7sk" --oneline
   ```
   *Condición de vulnerabilidad*: Retorna commits con la clave expuesta.

3. **Verificar directivas de caché en páginas con sesión**:
   Revisar `src/pages/index.astro` (líneas 2-5) y cotejar con `src/components/shared/Header.astro` (líneas 5-6).
   *Condición de vulnerabilidad*: `Cache-Control: public` presente sin `Vary: Cookie` en páginas con contenido dependiente de sesión.

4. **Verificar suite de pruebas unitarias**:
   ```bash
   npm run test:run
   ```
   (Actualmente 34 archivos, 201 pruebas pasando).
