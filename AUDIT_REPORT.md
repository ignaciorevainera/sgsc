# SGSC — Informe de Auditoría Técnica Integral y Hoja de Ruta

**Proyecto:** Solo Gente Súper Comprometida (SGSC)  
**Entorno Tecnológico:** Astro 6 (SSR, Vercel Serverless) / Tailwind CSS 4 / DaisyUI 5 / Supabase PostgreSQL / PostgREST  
**Fecha de Publicación:** 2026-09-25 (Actualizado: 2026-10-01)  
**Tipo de Auditoría:** Estática, Arquitectural, Rendimiento, UX/UI, Accesibilidad y Seguridad  
**Estado:** Concluido — 100% de Hallazgos Resueltos o Descartados por Diseño (58/58: 57 resueltos + 1 descartado por diseño) a través de Fases 1 a 9 y Fase Final de Cierre.  

---

## 1. Resumen Ejecutivo

### 1.1 Visión General del Proyecto
El proyecto **SGSC** constituye una plataforma de gestión deportiva y estadísticas de fútbol amateur con renderizado del lado del servidor (SSR) mediante Astro 6 (`output: 'server'`), desplegada sobre la infraestructura Edge/Serverless de **Vercel** (`@astrojs/vercel`) y respaldada por una base de datos **Supabase PostgreSQL** conectada vía `@supabase/ssr` y `@supabase/supabase-js`. El frontend implementa **Tailwind CSS 4** y **DaisyUI 5**, complementado por **Chart.js** para analítica visual de rendimiento y **Zod** para validación de datos en tiempo de ejecución.

La auditoría global ha determinado que el proyecto cuenta con bases de ingeniería encomiables:
- **Cumplimiento estricto de selección de columnas en PostgREST:** Se verificó la total ausencia de comodines `select(*)` en páginas, cumpliendo rigurosamente la regla central de `AGENTS.md`.
- **Validación robusta con esquemas tipados:** Los formularios administrativos implementan validación defensiva con Zod (`src/lib/schemas/adminSchemas.ts`).
- **Seguridad en base de datos:** Las vistas analíticas poseen `WITH (security_invoker = true)` en el entorno activo de Postgres, y la suite de pruebas unitarias cuenta con **34 archivos de test y 201 pruebas pasando al 100%**.

Sin embargo, el relevamiento exhaustivo por dominios ha descubierto **58 hallazgos técnicos** que comprometen la seguridad en producción, la escalabilidad de base de datos, la experiencia de usuario y el mantenimiento a largo plazo.

### 1.2 Métricas Consolidadas de la Auditoría
Se identificaron un total de **58 hallazgos** verificados empíricamente en el árbol de código:

| Dominio de Auditoría | Crítica | Alta | Media | Baja | Total |
|---|:---:|:---:|:---:|:---:|:---:|
| **R1: Seguridad y Control de Acceso** | 3 | 2 | 4 | 4 | **13** |
| **R2: Reutilización de Código y Detección de Duplicados** | 2 | 5 | 5 | 2 | **14** |
| **R3: Rendimiento y Optimización** | 1 | 7 | 9 | 4 | **21** |
| **R4: Calidad UX/UI y Accesibilidad** | 2 | 4 | 3 | 1 | **10** |
| **Totales Consolidados** | **8** | **18** | **21** | **11** | **58** |

### 1.3 Top 5 Vulnerabilidades y Cuellos de Botella Más Urgentes

1. **[SEC-01 - Crítica] Exposición pública de `create_complete_match` (`SECURITY DEFINER` ejecutable por `anon`):**  
   La función de base de datos `public.create_complete_match` tiene permisos de ejecución otorgados a los roles `anon` y `PUBLIC`. Cualquier usuario en Internet en posesión de la `SUPABASE_KEY` pública puede enviar un HTTP POST directo al endpoint RPC de Supabase e insertar partidos, planteles y marcadores arbitrarios, burlando por completo el middleware y el login administrativo de la aplicación.
2. **[SEC-02 - Crítica] Shared Cache Poisoning en CDN de Vercel por `Cache-Control: public` con UI de sesión:**  
   Las páginas públicas (`index.astro`, `matches.astro`, `ranking.astro`) emiten la cabecera `Cache-Control: public, s-maxage=300` sin la cabecera `Vary: Cookie`. Dado que `Header.astro` renderiza condicionalmente el menú administrativo si detecta sesión activa (`Astro.locals.session`), cuando un administrador navega una página pública, el CDN de Vercel almacena en su caché de borde la versión con accesos a la administración y la sirve a visitantes anónimos posteriores.
3. **[SEC-03 - Crítica] Ausencia de Roles (RBAC) en Middleware y Políticas RLS:**  
   Tanto el middleware en `src/middleware.ts` como las políticas RLS en Postgres solo comprueban la presencia de una sesión genérica (`auth.role() = 'authenticated'`). Si el registro público en Supabase se encuentra abierto o se crea una cuenta sin rol administrativo, dicho usuario adquiere acceso irrestricto al panel `/admin/*` y privilegios de escritura/eliminación sobre las tablas maestras.
4. **[PERF-DB-01 - Crítica] Descarga no paginada y filtrado en memoria de partidos históricos en SSR:**  
   La página `src/pages/matches.astro` descarga todos los partidos de la historia con sus planteles completos y campos asociados en cada petición para luego filtrar por fecha, sede y paginar (`.slice()`) en la memoria de Node.js en Vercel. Este patrón degrada drásticamente el TTFB y amenaza con quebrar la vista al alcanzar el límite predeterminado de 1000 filas de PostgREST.
5. **[UX-01 / UX-02 - Críticas] Anillo de foco global roto y controles de formulario sin foco visible (WCAG 2.4.7 Nivel AA):**  
   En `src/styles/accessibility.css`, el indicador de foco utiliza la variable sintácticamente inexistente en DaisyUI 5 `oklch(var(--p))`, lo que provoca que los navegadores descarten la regla CSS y anulen el anillo de foco en todo el sitio para usuarios de teclado. Simultáneamente, en `create.astro` y `BadgeGrid.astro`, botones radio y casillas ocultas con `sr-only` carecen de estilos `:focus-within`, haciendo totalmente invisible la selección del resultado del partido durante la navegación accesible.

---

## 2. Matriz Consolidada de Hallazgos

| ID | Dominio | Sev. | Estado | Ubicación en Repositorio | Líneas | Título Resumido | Impacto / Riesgo Principal | Esfuerzo |
|---|---|:---:|:---:|---|---|---|---|:---:|
| **SEC-01** | Seguridad | **Crítica** | ✅ Resuelto (F1) | Postgres / `types/database.types.ts` | 289-299 | `create_complete_match` ejecutable por rol `anon` | Creación no autorizada de partidos desde API pública evadiendo Auth | Bajo |
| **SEC-02** | Seguridad | **Crítica** | ✅ Resuelto (F1) | `src/components/shared/Header.astro` & públicas | 5-6, 160-252 | Cache Poisoning en CDN Vercel (`Cache-Control: public`) | Fuga de UI administrativa a usuarios anónimos en caché de borde | Bajo |
| **SEC-03** | Seguridad | **Crítica** | ✅ Resuelto (F5) | `src/middleware.ts` & Postgres RLS | 23-35, RLS | Ausencia de RBAC en middleware y políticas RLS | Cualquier cuenta autenticada obtiene control administrativo total | Medio |
| **SEC-04** | Seguridad | **Alta** | ✅ Resuelto (Fase Final / Cierre) | `opencode.jsonc` & Historial Git | 19-21, Commits | Claves API en texto plano en historial del repositorio | Exposición de credenciales de servicios externos en historial Git | Bajo |
| **SEC-05** | Seguridad | **Alta** | ✅ Resuelto (F2) | `src/lib/supabase.ts` & `src/middleware.ts` | 12-29, 10 | Doble instanciación de cliente SSR y cookies obsoletas | Errores 401 intermitentes en SSR tras refresco de tokens | Medio |
| **SEC-06** | Seguridad | **Media** | ✅ Resuelto (F1) | `src/lib/supabase.ts` | 5-6 | Ausencia de validación Fail-Fast de variables de entorno | Fallos silenciosos o cuelgues ante variables no definidas | Bajo |
| **SEC-07** | Seguridad | **Media** | ✅ Resuelto (F5) | `src/middleware.ts` | 6, 37-44 | Exclusión de `/login` en CSRF y validación solo de POST | Vulnerabilidad a Login CSRF y mutaciones PUT/DELETE desprotegidas | Bajo |
| **SEC-08** | Seguridad | **Media** | ✅ Resuelto (F8) | `src/pages/login.astro` | 17-36 | Sin rate limiting en login y sin protección HIBP | Exposición a ataques automatizados de fuerza bruta sobre credenciales | Medio |
| **SEC-09** | Seguridad | **Media** | ✅ Resuelto (F5) | `src/pages/players/[id].astro` | 412, 423 | Potencial Stored XSS en script JSON-LD | Inyección de script arbitrario si el apodo contiene caracteres `<` | Bajo |
| **SEC-10** | Seguridad | **Baja** | ✅ Resuelto (F5) | `src/pages/api/*` | `health.ts:17`, `players.ts:24` | Fuga de mensajes técnicos internos de Postgres en APIs | Exposición de esquema, nombres de tablas y constraints al cliente | Bajo |
| **SEC-11** | Seguridad | **Baja** | ✅ Resuelto (F5) | `vercel.json` | 22-45 | Ausencia de cabeceras CSP y HSTS en despliegue | Menor defensa en profundidad contra ataques XSS y degradación SSL | Bajo |
| **SEC-12** | Seguridad | **Baja** | ✅ Resuelto (F5) | `supabase/migrations/*_create_stats_views*.sql` | 2, 57, 134 | Vistas sin cláusula explícita `security_invoker` en DDL | Riesgo de que migraciones futuras revoquen el contexto invoker | Bajo |
| **SEC-13** | Seguridad | **Baja** | ✅ Resuelto (F8) | `src/pages/admin/matches/edit/[id].astro` | 104-167 | Edición de partidos multi-paso no atómica en cliente | Riesgo de desincronización y partidos huérfanos por fallas de red | Medio |
| **DUP-01** | Reuso | **Crítica** | ✅ Resuelto (F2) | `src/pages/admin/matches/create.astro` & `edit` | `create:243-328`, `edit:296-382` | Tabla de Convocatoria duplicada en páginas admin | Mantenimiento duplicado y desincronización de accesibilidad | Medio |
| **DUP-02** | Reuso | **Crítica** | ✅ Resuelto (F2) | `src/pages/badges/search.astro` & `players/badges` | `search:38-98`, `badges:28-99` | Pipeline de 70 líneas de orquestación de medallas | Lógica de cálculo dispersa e imposible de testear unitariamente | Medio |
| **DUP-03** | Reuso | **Alta** | ✅ Resuelto (F7) | `src/components/players/StatCard.astro` & `admin` | `StatCard:8-57`, `admin:5-30` | Fragmentación de tarjetas KPI y mapas de colores | Inconsistencias visuales y mantenimiento fragmentado en diseño | Bajo |
| **DUP-04** | Reuso | **Alta** | ✅ Resuelto (F5) | `src/pages/admin/players/create.astro` & `edit` | `create:16-45`, `edit:31-74` | Parsing y sanitización duplicada ignorando `playerForm.ts` | Duplicación de validación de formularios y utilidad huérfana | Bajo |
| **DUP-05** | Reuso | **Alta** | ✅ Resuelto (F4) | `src/pages/badges.astro` & `lib/gamification` | `badges:9-240`, `types:1-37` | Duplicación masiva del catálogo de medallas en frontmatter | Ruptura de única fuente de verdad; desincronización de reglas | Bajo |
| **DUP-06** | Reuso | **Alta** | ✅ Resuelto (F8) | `src/pages/admin/matches/create.astro` & `MatchCard` | `create:359-438`, `MatchCard:33` | Previsualización de partido recrea JSX de `MatchCard` | 110 líneas de DOM imperativo innecesario en el cliente | Medio |
| **DUP-07** | Reuso | **Alta** | ✅ Resuelto (F4) | `src/components/*` | Todo el árbol | Incumplimiento de la estructura `global/`, `ui/`, `features/` | Desorden estructural que desobedece las pautas de `AGENTS.md` | Medio |
| **DUP-08** | Reuso | **Media** | ✅ Resuelto (F7) | `src/pages/players/[id].astro` & `ProgressionChart` | `[id]:1123-1241`, `Prog:33-121` | Duplicación del ciclo de vida y gradientes de Chart.js | Código de inicialización de gráficos copiado entre SSR y CSR | Medio |
| **DUP-09** | Reuso | **Media** | ✅ Resuelto (F7) | `src/components/MatchCard.astro` & utilidades | `MatchCard:16-30`, `calendar:47` | División de planteles claro/oscuro y ordenamiento inline | Repetición recurrente de partición de arreglos de jugadores | Bajo |
| **DUP-10** | Reuso | **Media** | ✅ Resuelto (F7) | 8 archivos en `src/pages/` y `src/lib/` | Ver ficha DUP-10 | Desempaquetado manual de relaciones PostgREST (`[0]`) | Código repetitivo de protección de arreglos y tipado débil | Bajo |
| **DUP-11** | Reuso | **Media** | ✅ Resuelto (F7) | `src/pages/players/[id].astro` & `src/lib/stats` | `[id]:196-249`, `types:1-15` | Redefinición local de tipos `Outcome` y estilos de badges | Tipos e interfaces redundantes fuera de la capa de dominio | Bajo |
| **DUP-12** | Reuso | **Media** | ✅ Resuelto (F9) | `src/pages/matches.astro` & `calendar.astro` | `matches:28-60`, `calendar:21` | Consulta relacional pesada y cálculo de temporadas duplicado | Doble consulta a base de datos y cálculo redundante de años | Bajo |
| **DUP-13** | Reuso | **Baja** | ✅ Resuelto (F4) | `src/components/shared/PageHeader.astro` y otros | Totalidad de 4 archivos | Código inactivo / huérfano sin consumidores (`Dead Code`) | Ruido cognitivo en el repositorio y mantenimiento fantasma | Bajo |
| **DUP-14** | Reuso | **Baja** | ✅ Resuelto (F7) | 10 archivos en `src/lib/` y `src/pages/` | Ver ficha DUP-14 | Reinvención recurrente de porcentajes con protección /0 | Multiplicación de micro-lógicas aritméticas básicas | Bajo |
| **PERF-DB-01** | Rendimiento | **Crítica** | ✅ Resuelto (F2) | `src/pages/matches.astro` | 28-50, 64-85 | Ingesta no paginada y filtrado de partidos en memoria | Alto consumo de memoria en Vercel y truncamiento a 1000 filas | Medio |
| **PERF-DB-02** | Rendimiento | **Alta** | ✅ Resuelto (F2) | `src/pages/hall-of-fame.astro` | 88-103, 110-171 | Combinatoria $O(K^2)$ en Node.js sobre todo el historial | Consumo intensivo de CPU en servidor serverless en cada petición | Medio |
| **PERF-DB-03** | Rendimiento | **Alta** | ✅ Resuelto (F6) | `src/pages/players/[id].astro` | 55-100, 123-130 | Waterfall secuencial y escaneo de todos los jugadores | Latencia de red innecesaria (TTFB) y consumo de datos excesivo | Medio |
| **PERF-DB-04** | Rendimiento | **Alta** | ✅ Resuelto (F2) | `src/pages/players/[id]/badges.astro` & search | 33-38, 66-72, 77-79 | Cascada secuencial de 3 etapas con cláusulas `.in()` masivas | Múltiples viajes de ida y vuelta a la base de datos ralentizan SSR | Medio |
| **PERF-DB-05** | Rendimiento | **Media** | ✅ Resuelto (F6) | `src/pages/admin/matches/create.astro` & `edit` | `create:16-28`, `edit:21-42` | `await` secuenciales no paralelizados en carga de admin | Demora innecesaria en la carga de formularios administrativos | Bajo |
| **PERF-DB-06** | Rendimiento | **Media** | ✅ Resuelto (F6) | `src/pages/index.astro` | 21-26, 55 | Consulta redundante de conteo exacto de partidos en home | Petición HTTP extra a PostgREST sólo para verificar conexión | Bajo |
| **PERF-DB-07** | Rendimiento | **Media** | ✅ Resuelto (F6) | `src/pages/teams.astro` | 19-35 | Escaneo completo de `match_players` y conteo en memoria | Procesamiento innecesario en backend para jugadores fieles | Medio |
| **PERF-DB-08** | Rendimiento | **Media** | ✅ Resuelto (F6) | `src/pages/ranking.astro` | 51, 67-76 | Consulta especulativa que detona segundo query secuencial | Aumento de latencia si la temporada inicial no contiene datos | Bajo |
| **PERF-DB-09** | Rendimiento | **Alta** | ✅ Resuelto (F2) | `supabase/migrations/20260822231446*.sql` | Archivo de migración | Ausencia de índices en claves foráneas y fechas de partidos | Búsquedas secuenciales en Postgres en uniones y filtros frecuentes | Bajo |
| **PERF-DB-10** | Rendimiento | **Baja** | ✅ Resuelto (F6) | `src/types/database.types.ts` & `AGENTS.md` | 163-181, 274-286 | Vistas SQL precalculadas no consumidas en código | Código SQL mantenido en base de datos sin aprovechamiento | Bajo |
| **PERF-SSR-01** | Rendimiento | **Baja** | ❌ Descartado por Diseño | `src/pages/badges.astro`, `404.astro`, `500.astro` | `badges:1-361`, `404:1-45` | Ejecución Serverless en páginas estáticas sin `prerender` | Incompatible con SSR Auth: `Header.astro` requiere `Astro.locals.session` para renderizar navbar autenticada | Bajo |
| **PERF-SSR-02** | Rendimiento | **Alta** | ✅ Resuelto (F9) | `src/pages/calendar.astro` | 105-132 | DOM masivo por renderizado oculto de todos los partidos | Sobrecarga de transferencia HTML y parsing pesado en cliente | Medio |
| **PERF-SSR-03** | Rendimiento | **Media** | ✅ Resuelto (F6) | `src/middleware.ts` | 12-18, 23-35 | Evaluación de auth en públicas y chequeo doble en admin | Sobrecarga de latencia fija en cada petición atendida por SSR | Bajo |
| **PERF-SSR-04** | Rendimiento | **Media** | ✅ Resuelto (F6) | `src/pages/index.astro` & públicas | `index:2-5`, `matches:2-5` | Cabeceras de caché CDN agresivas en rutas semi-dinámicas | Riesgo de entrega de vistas caducadas tras cambios recientes | Bajo |
| **PERF-SSR-05** | Rendimiento | **Baja** | ✅ Resuelto (F6) | `astro.config.mjs` | 27-30 | Prefetch excesivo al pasar el cursor (`prefetchAll: true`) | Ráfagas de peticiones SSR innecesarias sobre el servidor Vercel | Bajo |
| **PERF-ASSET-01**| Rendimiento | **Media** | ✅ Resuelto (F8) | `src/components/MatchCard.astro` y otros | Múltiples componentes | Inyección masiva de SVG inline en tarjetas repetitivas | Inflado del tamaño del documento HTML por markup vectorial | Medio |
| **PERF-ASSET-02**| Rendimiento | **Baja** | ✅ Resuelto (F7) | `src/styles/global.css` & `Main.astro` | `global:1-13`, `Main:64` | Métricas de fuente tipográfica sin override para CLS | Pequeño salto visual durante la descarga de la fuente primaria | Bajo |
| **PERF-BUNDLE-01**| Rendimiento | **Alta** | ✅ Resuelto (F4) | `src/pages/players/[id].astro` & `ProgressionChart`| 1124, 34 | Importación monolítica `chart.js/auto` (203 kB JS) | Carga de controladores de gráficos innecesarios en navegador | Bajo |
| **PERF-BUNDLE-02**| Rendimiento | **Media** | ✅ Resuelto (F4) | `src/components/features/ux/ShareButtons.astro` | 42 | Import estático ávido de `html-to-image` en carga inicial | 15.2 kB de JS descargados aunque el usuario no use la función | Bajo |
| **PERF-BUNDLE-03**| Rendimiento | **Media** | ✅ Resuelto (F7) | `src/pages/teams-builder.astro` | 188-518 | Script no empaquetado de 330 líneas con JSON serializado | Bloqueo de hidratación y mezcla de datos masivos en el HTML | Medio |
| **PERF-BUNDLE-04**| Rendimiento | **Baja** | ✅ Resuelto (F4) | `package.json` | 20, 22 | Paquetes de fuentes huérfanas en dependencias (`roboto-mono`) | Aumento innecesario del árbol de dependencias del proyecto | Bajo |
| **UX-01** | UX / A11y | **Crítica** | ✅ Resuelto (F1) | `src/styles/accessibility.css` | 7 | Anillo de foco global roto por variable legacy `--p` | Navegación por teclado completamente sin indicador visual | Bajo |
| **UX-02** | UX / A11y | **Crítica** | ✅ Resuelto (F1) | `src/pages/admin/matches/create.astro` & badges | 162, 189, 215, 28 | Foco invisible en radios y checks `sr-only` sin `:focus-within`| Selección a ciegas en creación de partidos para usuarios de teclado | Bajo |
| **UX-03** | UX / A11y | **Alta** | ✅ Resuelto (F1) | `src/pages/admin/matches/create.astro` & `edit` | 248-265, 294-323 | 90+ radio buttons de convocatoria sin `aria-label` | Lectores de pantalla no informan jugador ni equipo asignado | Bajo |
| **UX-04** | UX / A11y | **Alta** | ✅ Resuelto (F3) | `src/pages/teams-builder.astro` & `MatchPlayerRoster` | `teams:81`, `roster:45` | Touch targets críticos inferiores a 44x44px (14px a 24px) | Alta tasa de error táctil al seleccionar equipos en móviles | Bajo |
| **UX-05** | UX / A11y | **Alta** | ✅ Resuelto (F3) | `src/pages/matches.astro` & `players/[id]` | `matches:266`, `[id]:444` | Salto de jerarquía de títulos (`h1 -> h3`) y sin `h1` visible | Incumplimiento de WCAG 1.3.1 y navegación desorientada | Bajo |
| **UX-06** | UX / A11y | **Alta** | ✅ Resuelto (F3) | `src/pages/awards.astro` & admin índices | 17-27, 9-16, 10-21 | Sin captura de errores en DB y componente `Skeleton` inerte | Mensajes falsos de "Sin registros" ante caídas de conexión | Bajo |
| **UX-07** | UX / A11y | **Media** | ✅ Resuelto (F3) | `src/pages/ranking.astro`, `matches.astro`, etc. | 327, 308, 186, 154 | Bypass de ClientRouter vía `window.location.href` | Parpadeo en blanco y anulación de barra de progreso en filtros | Bajo |
| **UX-08** | UX / A11y | **Media** | ✅ Resuelto (F3) | `src/components/shared/TableWrapper.astro` y otros| 9-13, 160-168 | Tablas con `div` sin ARIA y desbordamiento sin foco teclado | Imposibilidad de desplazar tablas por teclado en móvil | Bajo |
| **UX-09** | UX / A11y | **Media** | ✅ Resuelto (F3) | `src/pages/teams.astro`, `matches/index.astro`, etc.| 171, 194, 115 | Colores fijos de Tailwind y fallo de contraste en modo oscuro | Deslumbramiento en tema oscuro y ratio de contraste < 1.4:1 | Bajo |
| **UX-10** | UX / A11y | **Baja** | ✅ Resuelto (F3) | `src/pages/hall-of-fame.astro` y otros | 401, 65, 25, 16-22 | Animación sin `motion-reduce`, labels `sr-only`, scroll oculto| Pequeñas inconsistencias de accesibilidad cognitiva y tema | Bajo |

---

## 3. Fichas Técnicas Detalladas por Dominio

### R1. Seguridad y Control de Acceso

#### SEC-01 — `public.create_complete_match` `SECURITY DEFINER` ejecutable por `anon`
- **Severidad:** Crítica  
- **Esfuerzo:** Bajo  
- **Estado:** ✅ **Resuelto (Fase 1)** — Migración aplicada en Supabase y commit `0111daf`
- **Verificación:** `tests/unit/db/rpcSecurity.test.ts` y consulta `information_schema.routine_privileges` confirmando revocación a `PUBLIC` y `anon`.
- **Ubicación Verificada:**
  - Definición en base de datos Postgres: `public.create_complete_match`
  - Tipos TypeScript: `src/types/database.types.ts:289-299`
  - Invocación en UI: `src/pages/admin/matches/create.astro:61-67`
  - Alerta de Supabase Security Advisor: `0028_anon_security_definer_function_executable`
- **Descripción y Causa Raíz:**  
  La función PL/pgSQL `create_complete_match` fue creada con el modificador `SECURITY DEFINER` en el esquema `public`. Por defecto, PostgreSQL otorga permisos de ejecución al pseudorol `PUBLIC`. En Supabase, el rol `anon` hereda de `PUBLIC`, lo que significa que la función queda expuesta en la API PostgREST (`POST /rest/v1/rpc/create_complete_match`). Un atacante sin autenticar puede invocar este endpoint utilizando la anon key expuesta en el frontend y registrar partidos y jugadores a voluntad, salteándose el middleware y las políticas RLS.
- **Propuesta Técnica de Remediación:**  
  Ejecutar una migración en Postgres para revocar permisos anónimos y validar internamente la sesión y el rol:
  ```sql
  -- 1. Revocar permisos a roles públicos y anónimos
  REVOKE EXECUTE ON FUNCTION public.create_complete_match(date, uuid, text, uuid[], uuid[]) FROM PUBLIC, anon;
  GRANT EXECUTE ON FUNCTION public.create_complete_match(date, uuid, text, uuid[], uuid[]) TO authenticated;

  -- 2. Asegurar validación de privilegios en el cuerpo de la función
  CREATE OR REPLACE FUNCTION public.create_complete_match(
    p_date date,
    p_field_id uuid,
    p_result text,
    p_light_players uuid[],
    p_dark_players uuid[]
  ) RETURNS uuid
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO 'public'
  AS $$
  DECLARE
    new_match_id uuid;
    player_id uuid;
  BEGIN
    -- Validar autenticación
    IF auth.uid() IS NULL THEN
      RAISE EXCEPTION 'Acceso denegado: se requiere autenticación.' USING ERRCODE = '42501';
    END IF;

    -- Validar rol de administrador
    IF coalesce((auth.jwt() -> 'app_metadata' ->> 'role'), '') <> 'admin' THEN
      RAISE EXCEPTION 'Permiso insuficiente: solo administradores pueden registrar partidos.' USING ERRCODE = '42501';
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

#### SEC-02 — Shared Cache Poisoning en CDN Vercel por `Cache-Control: public` con UI de Sesión
- **Severidad:** Crítica  
- **Esfuerzo:** Bajo  
- **Estado:** ✅ **Resuelto (Fase 1)** — Commit `6ec22aa`
- **Verificación:** `tests/unit/lib/cache.test.ts` (pruebas de headers private vs public y append de Vary: Cookie) y build exitoso.
- **Ubicación Verificada:**
  - `src/components/shared/Header.astro:5-6, 160-252`
  - `src/pages/index.astro:2-5`
  - `src/pages/ranking.astro:3-6`
  - `src/pages/matches.astro:3-6`
  - `src/pages/players/index.astro:4-7`
- **Descripción y Causa Raíz:**  
  Las páginas públicas establecen la cabecera `Cache-Control: public, max-age=60, s-maxage=300`. Al mismo tiempo, el componente de layout común `Header.astro` inspecciona `Astro.locals.session` en el servidor para mostrar el menú de administrador ("Panel de Control", "Nuevo Partido", "Cerrar Sesión") si existe un usuario conectado. Si un administrador navega una página pública, la Edge Network de Vercel almacena en caché el HTML resultante (que contiene los enlaces y controles de administración) durante 5 minutos y lo entrega a visitantes anónimos que lleguen después.
- **Propuesta Técnica de Remediación:**  
  Crear una utilidad para configurar la cabecera de caché de forma segura en `src/lib/utils/cache.ts`:
  ```typescript
  // src/lib/utils/cache.ts
  import type { AstroGlobal } from "astro";

  export function applyEdgeCache(Astro: AstroGlobal, maxAge = 60, sMaxAge = 300) {
    if (Astro.locals.session) {
      // Si hay sesión activa, prohibir estrictamente el almacenamiento en caché compartido
      Astro.response.headers.set("Cache-Control", "private, no-cache, no-store, must-revalidate");
    } else {
      Astro.response.headers.set(
        "Cache-Control",
        `public, max-age=${maxAge}, s-maxage=${sMaxAge}, stale-while-revalidate=600`
      );
      // Informar al CDN que la caché depende del estado de cookies
      Astro.response.headers.append("Vary", "Cookie");
    }
  }
  ```

---

#### SEC-03 — Falta de Autorización RBAC en Middleware y Políticas RLS Postgres
- **Severidad:** Crítica  
- **Esfuerzo:** Medio  
- **Ubicación Verificada:**
  - `src/middleware.ts:23-35`
  - Políticas RLS en tablas `players`, `matches`, `match_players` (`pg_policies`)
- **Descripción y Causa Raíz:**  
  En `src/middleware.ts`, el acceso a `/admin/*` únicamente comprueba `const { data: { user } } = await supabase.auth.getUser(); if (!user) return context.redirect("/login")`. Igualmente, las directivas RLS de Postgres utilizan la condición `auth.role() = 'authenticated'`. Cualquier usuario registrado adquiere automáticamente este rol, ganando acceso completo de administración y permisos para insertar, actualizar o borrar registros en las tablas clave.
- **Propuesta Técnica de Remediación:**  
  1. Validar el claim de rol en el middleware:
  ```typescript
  // src/middleware.ts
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
  2. Ajustar las políticas RLS en PostgreSQL:
  ```sql
  DROP POLICY IF EXISTS "Admins pueden modificar players" ON public.players;
  CREATE POLICY "Solo admins pueden modificar players" ON public.players
    FOR ALL
    TO authenticated
    USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
    WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
  ```

---

#### SEC-04 — Claves de API / Secretos Expuestos en Historial de Git (`opencode.jsonc`)
- **Severidad:** Alta  
- **Esfuerzo:** Bajo  
- **Estado:** ✅ **Resuelto (Fase Final / Cierre de Auditoría)**
- **Verificación:** Ejecución de `git-filter-repo --invert-paths --path opencode.jsonc --force`, purga irreversible de claves `ctx7sk-` y `sk-user-` en todo el historial (`git log --all --full-history -- opencode.jsonc` vacío), plantilla `opencode.example.jsonc` creada y test automatizado de regresión en `tests/unit/config/gitSecretsAudit.test.ts`.
- **Ubicación Verificada:**
  - `opencode.jsonc:19-21` (archivo en working tree)
  - Commits en el historial: `6ddcb74` y `2746897`
- **Descripción y Causa Raíz:**  
  El archivo de configuración local `opencode.jsonc` contenía credenciales de API activas de servicios externos (`TestSprite` y `Context7`). Aunque el archivo se añadió a `.gitignore`, las claves permanecen en texto plano dentro del historial de commits de Git, lo que permite su extracción a cualquiera con acceso de lectura al repositorio.
- **Propuesta Técnica de Remediación:**  
  1. Revocar y reemitir de forma inmediata las claves en los paneles de TestSprite y Context7.
  2. Modificar `opencode.jsonc` para referenciar variables de entorno.
  3. Purgar los secretos del historial con `git-filter-repo`:
  ```bash
  git filter-repo --invert-paths --path opencode.jsonc
  ```

---

#### SEC-05 — Doble Instanciación de Cliente SSR y Token Refresh Stale en Astro
- **Severidad:** Alta  
- **Esfuerzo:** Medio  
- **Ubicación Verificada:**
  - `src/lib/supabase.ts:12-29`
  - `src/middleware.ts:10`
  - Múltiples páginas admin (`admin/index.astro:9`, `matches/create.astro:13`, etc.)
- **Descripción y Causa Raíz:**  
  En cada petición, `middleware.ts` invoca `createAstroSupabase(context)`. Si el token expiró, `@supabase/ssr` refresca la sesión e intenta escribir las nuevas cookies en la respuesta. Luego, el frontmatter de la página `.astro` vuelve a llamar a `createAstroSupabase(Astro)`, pero el método `getAll()` vuelve a leer `context.request.headers.get("Cookie")`, recibiendo el token expirado original de la petición del cliente. Esto ocasiona fallos de autenticación 401 intermitentes en llamadas a Supabase.
- **Propuesta Técnica de Remediación:**  
  Instanciar el cliente Supabase una única vez por petición en el middleware y almacenarlo en `context.locals.supabase`:
  ```typescript
  // src/middleware.ts
  const supabase = createAstroSupabase(context);
  context.locals.supabase = supabase;
  ```
  En las páginas Astro:
  ```typescript
  // En lugar de: const supabase = createAstroSupabase(Astro);
  const { supabase } = Astro.locals;
  ```

---

#### SEC-06 — Ausencia de Validación Fail-Fast de Variables de Entorno en Runtime
- **Severidad:** Media  
- **Esfuerzo:** Bajo  
- **Estado:** ✅ **Resuelto (Fase 1)** — Commit `e3e064b`
- **Verificación:** `tests/unit/lib/supabase.test.ts` (4 pruebas pasando incluyendo error descriptivo ante variables ausentes).
- **Ubicación Verificada:** `src/lib/supabase.ts:5-6`
- **Descripción y Causa Raíz:**  
  `supabaseUrl` y `supabaseAnonKey` se leen directamente de `import.meta.env` sin validar su presencia o validez sintáctica. Si alguna variable no está configurada en Vercel, el cliente se inicializa con `undefined`, causando fallos crípticos durante la ejecución de consultas en lugar de abortar en el arranque con un error descriptivo.
- **Propuesta Técnica de Remediación:**  
  ```typescript
  // src/lib/supabase.ts
  const supabaseUrl = import.meta.env.SUPABASE_URL;
  const supabaseAnonKey = import.meta.env.SUPABASE_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error("[Config Error] SUPABASE_URL y SUPABASE_KEY son requeridas.");
  }
  ```

---

#### SEC-07 — Protección CSRF Incompleta (Exclusión de `/login`, Solo Método `POST`)
- **Severidad:** Media  
- **Esfuerzo:** Bajo  
- **Ubicación Verificada:**
  - `src/middleware.ts:6, 37-44`
  - `src/lib/utils/csrf.ts:1-21`
  - `src/pages/login.astro:17-36`
- **Descripción y Causa Raíz:**  
  La lista de rutas protegidas contra CSRF `CSRF_PROTECTED_PREFIXES = ["/admin", "/api/auth/signout"]` omite la ruta `/login`. Además, la validación se restringe únicamente al método `POST`. Esto permite ataques de Login CSRF y no contempla mutaciones que pudieran enviarse vía `PUT`, `PATCH` o `DELETE`.
- **Propuesta Técnica de Remediación:**  
  Actualizar `src/middleware.ts`:
  ```typescript
  const CSRF_PROTECTED_PREFIXES = ["/admin", "/api/", "/login"];
  const MUTATION_METHODS = ["POST", "PUT", "PATCH", "DELETE"];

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
  ```

---

#### SEC-08 — Ausencia de Rate Limiting en `/login` y Protección de Contraseñas
- **Severidad:** Media  
- **Esfuerzo:** Medio  
- **Estado:** ✅ **Resuelto (Fase 8)** — Rama `feat/fase-8-transaccionalidad-y-blindaje`  
- **Verificación:** `tests/unit/lib/rateLimit.test.ts` y `tests/unit/pages/loginRateLimit.test.ts` (Rate limiter con ventana deslizante en memoria en `src/lib/utils/rateLimit.ts` e integración en `/login` retornando HTTP 429 y cabecera `Retry-After`).  
- **Ubicación Verificada:** `src/pages/login.astro:17-36` y `src/lib/utils/rateLimit.ts`
- **Descripción y Causa Raíz:**  
  El endpoint de inicio de sesión no implementaba ningún control de tasa de intentos por dirección IP. Un atacante podía ejecutar ataques de fuerza bruta automatizados contra la cuenta del administrador. Adicionalmente, el advisor de Supabase advertía que la protección contra contraseñas filtradas (HaveIBeenPwned) se encontraba desactivada.
- **Propuesta Técnica de Remediación:**  
  1. Habilitar "Leaked Password Protection" en el panel de control de Supabase Auth.
  2. Implementar un limitador de tasa de peticiones con ventana deslizante (`rateLimit.ts`) para restringir el endpoint a un máximo de 5 intentos por minuto por IP retornando HTTP 429 y cabecera `Retry-After`.

---

#### SEC-09 — Potencial Stored XSS en Script JSON-LD de `players/[id].astro`
- **Severidad:** Media  
- **Esfuerzo:** Bajo  
- **Ubicación Verificada:** `src/pages/players/[id].astro:412, 423`
- **Descripción y Causa Raíz:**  
  El script Schema.org se renderiza mediante `<script is:inline type="application/ld+json" set:html={JSON.stringify(jsonLd)} />`. Si el apodo de un jugador contiene la secuencia `</script><script>alert(1)</script>`, el parser HTML del navegador cerrará inmediatamente el bloque JSON y ejecutará el script malicioso inyectado.
- **Propuesta Técnica de Remediación:**  
  Sanitizar los caracteres de apertura `<` en el JSON serializado:
  ```typescript
  const safeJsonLd = JSON.stringify(jsonLd).replace(/</g, "\\u003c");
  ```
  ```astro
  <script is:inline type="application/ld+json" set:html={safeJsonLd} />
  ```

---

#### SEC-10 — Fuga de Mensajes de Error Internos de Base de Datos en APIs
- **Severidad:** Baja  
- **Esfuerzo:** Bajo  
- **Ubicación Verificada:**
  - `src/pages/api/health.ts:17`
  - `src/pages/api/players.ts:24`
  - `src/pages/api/search.ts:27-30`
- **Descripción y Causa Raíz:**  
  Las respuestas HTTP 500 retornan directamente `error.message` originado por PostgREST. Esto revela a clientes externos detalles internos del motor de base de datos como nombres de tablas, columnas o violaciones de restricciones.
- **Propuesta Técnica de Remediación:**  
  Registrar el error detallado en el log del servidor y responder al cliente con un mensaje genérico sanitizado:
  ```typescript
  if (error) {
    console.error("[API Error]", error);
    return new Response(JSON.stringify({ error: "Error interno del servidor" }), {
      status: 500,
      headers: { "Content-Type": "application/json" }
    });
  }
  ```

---

#### SEC-11 — Ausencia de Cabeceras CSP y HSTS en `vercel.json`
- **Severidad:** Baja  
- **Esfuerzo:** Bajo  
- **Ubicación Verificada:** `vercel.json:22-45`
- **Descripción y Causa Raíz:**  
  `vercel.json` configura cabeceras de seguridad (`X-Frame-Options`, `X-Content-Type-Options`), pero no define `Content-Security-Policy` ni `Strict-Transport-Security` (HSTS), reduciendo las defensas en profundidad ante ataques de scripting o degradación a conexiones no seguras.
- **Propuesta Técnica de Remediación:**  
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

#### SEC-12 — Vistas en Migración SQL Sin Cláusula Explícita `WITH (security_invoker = true)`
- **Severidad:** Baja  
- **Esfuerzo:** Bajo  
- **Ubicación Verificada:** `supabase/migrations/20260822231446_create_stats_views_20260820.sql:2, 57, 134`
- **Descripción y Causa Raíz:**  
  Aunque las vistas están configuradas correctamente en la base de datos de producción activa, el archivo de migración en el repositorio no incluye la directiva `WITH (security_invoker = true)`. Replicar el repositorio en un entorno local o de CI crearía vistas con privilegios `SECURITY DEFINER` por defecto.
- **Propuesta Técnica de Remediación:**  
  Modificar el archivo DDL de migración:
  ```sql
  CREATE OR REPLACE VIEW view_player_streaks
  WITH (security_invoker = true) AS ...
  ```

---

#### SEC-13 — Falta de Transaccionalidad / RPC Atómico en Edición de Partidos
- **Severidad:** Baja  
- **Esfuerzo:** Medio  
- **Estado:** ✅ **Resuelto (Fase 8)** — Rama `feat/fase-8-transaccionalidad-y-blindaje`  
- **Verificación:** `tests/unit/db/updateCompleteMatchRpc.test.ts` y migración `supabase/migrations/20261001000000_update_complete_match_rpc.sql` con verificación RBAC. Invocación atómica consumida en `src/pages/admin/matches/edit/[id].astro`.  
- **Ubicación Verificada:** `src/pages/admin/matches/edit/[id].astro:104-167` y migración SQL
- **Descripción y Causa Raíz:**  
  La actualización de partidos ejecutaba operaciones individuales secuenciales desde el navegador: UPDATE de `matches`, DELETE en `match_players` e INSERT de la nueva convocatoria. Si se producía un corte de red tras el DELETE, el rollback client-side fallaba y el partido quedaba huérfano sin jugadores.
- **Propuesta Técnica de Remediación:**  
  Crear una función RPC `update_complete_match` en Postgres que encapsule las tres operaciones dentro de una transacción atómica `BEGIN ... COMMIT` con verificación de rol administrativo y permisos restringidos.

---

### R2. Reutilización de Código y Detección de Duplicados

#### DUP-01 — Tabla de Convocatoria de Jugadores Duplicada en Páginas Admin
- **Severidad:** Crítica  
- **Esfuerzo:** Medio  
- **Ubicación Verificada:**
  - `src/pages/admin/matches/create.astro:243-328, 705-731`
  - `src/pages/admin/matches/edit/[id].astro:296-382`
- **Descripción y Causa Raíz:**  
  Un bloque idéntico de 85 líneas que maqueta la tabla con cabecera fija, buscador y selectores de equipo (`none`, `light`, `dark`) fue copiado textualmente entre la página de creación y la de edición. Además, en `create.astro`, 30 líneas de JavaScript duplican esta misma estructura inyectando HTML vía string templates para agregar jugadores en caliente.
- **Propuesta Técnica de Remediación:**  
  Extraer el componente reutilizable `src/components/features/admin/MatchPlayerRoster.astro`:
  ```astro
  ---
  // src/components/features/admin/MatchPlayerRoster.astro
  interface Props {
    players: Array<{ id: string; nickname: string; is_guest: boolean | null }>;
    lightIds?: string[];
    darkIds?: string[];
  }
  const { players, lightIds = [], darkIds = [] } = Astro.props;
  ---
  <div class="max-h-96 overflow-auto rounded-xl border border-base-300 shadow-md">
    <!-- Tabla única de convocatoria con accesibilidad integrada -->
  </div>
  ```
  Invocación limpia en `create.astro` y `edit/[id].astro`:
  `<MatchPlayerRoster players={players} lightIds={lightIds} darkIds={darkIds} />`

---

#### DUP-02 — Pipeline de 70 Líneas de Orquestación de Medallas Duplicado
- **Severidad:** Crítica  
- **Esfuerzo:** Medio  
- **Ubicación Verificada:**
  - `src/pages/badges/search.astro:38-98`
  - `src/pages/players/[id]/badges.astro:28-99`
  - `src/pages/players/[id].astro:50-130`
- **Descripción y Causa Raíz:**  
  Ambas páginas ejecutan la misma secuencia de 7 consultas a Supabase (`view_player_stats_all_time`, `view_player_stats_yearly`, `match_players`, etc.), transformaciones estadísticas (`computeStreaks`, `rollingWinRate`, `computeColorStats`) y construcción del payload para `computePlayerBadges`.
- **Propuesta Técnica de Remediación:**  
  Encapsular el pipeline en una función de servicio en `src/lib/gamification/badges.ts`:
  ```typescript
  export async function fetchPlayerBadgeData(
    supabase: SupabaseClient<Database>,
    playerId: string
  ): Promise<{ badges: PlayerBadgeResult; nickname: string } | null> {
    // Orquestación centralizada de consultas y transformaciones
  }
  ```
  Permite reducir ~130 líneas duplicadas en las páginas públicas a una única llamada.

---

#### DUP-03 — Fragmentación de Tarjetas KPI (`StatCard`) y Mapas de Color
- **Severidad:** Alta  
- **Esfuerzo:** Bajo  
- **Estado:** ✅ **Resuelto (Fase 7)** - Rama `feat/fase-7-reuso-y-frontend`  
- **Verificación:** `tests/unit/components/statCard.test.ts` (átomo unificado `src/components/ui/StatCard.astro`, soporte de variantes `boxed` y `compact`, DaisyUI 5 tokens, delegación en componentes legacy).  
- **Ubicación Verificada:**
  - `src/components/players/StatCard.astro:8-57`
  - `src/components/admin/StatCard.astro:5-30`
  - `src/components/players/InfoCard.astro:18-47`
  - `src/components/admin/ActionCard.astro:22-51`
- **Descripción y Causa Raíz:**  
  Existen dos implementaciones independientes de `StatCard` con APIs incompatibles y cuatro mapas de colores desconectados entre sí, provocando inconsistencias visuales en paddings, bordes y colores.
- **Propuesta Técnica de Remediación:**  
  Unificar en el átomo `src/components/ui/StatCard.astro`:
  ```astro
  ---
  interface Props {
    value: number | string;
    label: string;
    icon: string;
    color?: "primary" | "secondary" | "accent" | "info" | "success" | "warning" | "error";
    variant?: "badge" | "boxed" | "compact";
  }
  ---
  ```
  Centralizar el mapeo de colores con clases semánticas de DaisyUI (`text-primary`, `bg-primary/10`).

---

#### DUP-04 — Parsing y Validación Duplicada de Formularios Admin (Bipass de `playerForm.ts`)
- **Severidad:** Alta  
- **Esfuerzo:** Bajo  
- **Ubicación Verificada:**
  - `src/pages/admin/players/create.astro:16-45`
  - `src/pages/admin/players/edit/[id].astro:31-74`
  - `src/lib/utils/playerForm.ts:8-31`
- **Descripción y Causa Raíz:**  
  La utilidad `parsePlayerFormData` fue creada y tipada en `playerForm.ts`, pero ninguna de las páginas administrativas la importa; en su lugar, ambas reimplementan manualmente la lectura y validación de campos.
- **Propuesta Técnica de Remediación:**  
  Conectar `parsePlayerFormData` en ambas páginas y crear un componente `ClearableInput.astro` para campos con botón de limpieza.

---

#### DUP-05 — Duplicación Masiva del Catálogo de Medallas en Frontmatter
- **Severidad:** Alta  
- **Esfuerzo:** Bajo  
- **Ubicación Verificada:**
  - `src/pages/badges.astro:9-48, 51-240`
  - `src/lib/gamification/badges.ts:31-180`
  - `src/lib/gamification/types.ts:1-37`
- **Descripción y Causa Raíz:**  
  `badges.astro` copia textualmente arrays de medallas, umbrales y estilos que ya existen exportados en `badges.ts` y `types.ts`, duplicando más de 230 líneas de código y rompiendo el principio de fuente única de verdad.
- **Propuesta Técnica de Remediación:**  
  Eliminar las declaraciones manuales en `badges.astro` e importar directamente `PROGRESSIVE_BADGES`, `SPECIAL_BADGES`, `TIER_STYLES` y `TIER_ORDER` desde `@/lib/gamification`.

---

#### DUP-06 — Previsualización de Partidos en Admin Recreando JSX de `MatchCard`
- **Severidad:** Alta  
- **Esfuerzo:** Medio  
- **Estado:** ✅ **Resuelto (Fase 8)** — Rama `feat/fase-8-transaccionalidad-y-blindaje`  
- **Verificación:** `tests/unit/ux/matchPreview.test.ts` y `tests/unit/admin/createMatchPreview.test.ts` (desacoplamiento de modelo de previsualización y renderizado DOM seguro sin interpolación en `src/lib/ux/matchPreview.ts`, consumido en `create.astro`).  
- **Ubicación Verificada:**
  - `src/pages/admin/matches/create.astro:359-438, 523-633`
  - `src/components/MatchCard.astro:33-128`
  - `src/lib/ux/matchPreview.ts`
- **Descripción y Causa Raíz:**  
  El modal de previsualización `#preview_modal` replicaba la estructura HTML completa de `MatchCard`. En el cliente, un script de 110 líneas manipulaba el DOM e inyectaba nodos `span` para emular badges con clases hardcodeadas y lógica acoplada.
- **Propuesta Técnica de Remediación:**  
  Desacoplar el modelo de datos de previsualización en `src/lib/ux/matchPreview.ts`, estructurar la preparación tipada del modelo y renderizar en el cliente con manipulación DOM segura (`textContent`, createElement) manteniendo consistencia con `MatchCard`.

---

#### DUP-07 — Incumplimiento de la Estructura de Directorios de Componentes de `AGENTS.md`
- **Severidad:** Alta  
- **Esfuerzo:** Medio  
- **Ubicación Verificada:** Árbol completo bajo `src/components/`
- **Descripción y Causa Raíz:**  
  `AGENTS.md` estipula: `global/`, `ui/`, `sections/`, `features/<name>/`. Actualmente no existe `global/` (`Header` y `Footer` están en `shared/`), `ui/` solo contiene un archivo y componentes atómicos están dispersos en múltiples ubicaciones.
- **Propuesta Técnica de Remediación:**  
  Ejecutar una reorganización guiada:
  1. Mover `src/components/shared/Header.astro` y `Footer.astro` a `src/components/global/`.
  2. Mover componentes base (`Avatar`, `Badge`, `Alert`, `Card`, `StatCard`, etc.) a `src/components/ui/`.
  3. Agrupar módulos de dominio bajo `src/components/features/`.
  4. Actualizar rutas de importación en páginas y tests unitarios.

---

#### DUP-08 — Duplicación del Ciclo de Vida y Gradientes de Chart.js
- **Severidad:** Media  
- **Esfuerzo:** Medio  
- **Estado:** ✅ **Resuelto (Fase 7)** - Rama `feat/fase-7-reuso-y-frontend`  
- **Verificación:** `tests/unit/lib/ux/chartTheme.test.ts` (helper `createChartGradient` en `src/lib/ux/chartTheme.ts` consumido en `ProgressionChart.astro` y `players/[id].astro`).  
- **Ubicación Verificada:**
  - `src/pages/players/[id].astro:1123-1241`
  - `src/components/features/gamification/ProgressionChart.astro:33-121`
- **Descripción y Causa Raíz:**  
  Ambos archivos configuran gradientes de Canvas con matemáticas idénticas, instancian mapas de gráficos y gestionan suscripciones de cambio de tema duplicadas.
- **Propuesta Técnica de Remediación:**  
  Extender `src/lib/ux/chartTheme.ts` con funciones helper `createChartGradient(...)` y `createThemeAwareChart(...)`.

---

#### DUP-09 — Lógica de División de Equipos y Ordenamiento Repetida Inline
- **Severidad:** Media  
- **Esfuerzo:** Bajo  
- **Estado:** ✅ **Resuelto (Fase 7)** - Rama `feat/fase-7-reuso-y-frontend`  
- **Verificación:** `tests/unit/lib/splitMatchTeams.test.ts` (utilidad `splitMatchTeams` en `src/lib/utils/matchPlayerList.ts` consumida en `MatchCard.astro`).  
- **Ubicación Verificada:**
  - `src/components/MatchCard.astro:16-30`
  - `src/lib/utils/calendarGraph.ts:47-54`
  - `src/pages/admin/matches/create.astro:504-515`
- **Descripción y Causa Raíz:**  
  Filtrado y ordenamiento alfabético de jugadores claros y oscuros repetido inline sin utilizar `matchPlayerList.ts`.
- **Propuesta Técnica de Remediación:**  
  Agregar `splitMatchTeams(matchPlayers)` en `src/lib/utils/matchPlayerList.ts`.

---

#### DUP-10 — Desempaquetado Manual de Relaciones PostgREST (`[0]`) Repetido
- **Severidad:** Media  
- **Esfuerzo:** Bajo  
- **Estado:** ✅ **Resuelto (Fase 7)** - Rama `feat/fase-7-reuso-y-frontend`  
- **Verificación:** `tests/unit/lib/unwrapRelation.test.ts` (función genérica tipada `unwrapRelation` en `src/lib/supabase.ts` consumida en `colorStats.ts` y `headToHead.ts`).  
- **Ubicación Verificada:** 8 archivos (`players/[id].astro:113`, `teams.astro:31`, `hall-of-fame.astro:117`, etc.)
- **Descripción y Causa Raíz:**  
  El patrón ternario defensivo `Array.isArray(x) ? x[0] : x` se repite en múltiples módulos para normalizar respuestas relacionales de PostgREST.
- **Propuesta Técnica de Remediación:**  
  Crear la función genérica tipada `unwrapRelation<T>(val: T | T[] | null | undefined): T | null` en `src/lib/supabase.ts`.

---

#### DUP-11 — Redefinición Local de Tipos `Outcome` y Estilos de Badges
- **Severidad:** Media  
- **Esfuerzo:** Bajo  
- **Estado:** ✅ **Resuelto (Fase 7)** - Rama `feat/fase-7-reuso-y-frontend`  
- **Verificación:** `tests/unit/lib/stats/outcomes.test.ts` (centralización de `OutcomeConfig` y `getOutcomeConfig` en `src/lib/stats/outcomes.ts` y consumo en `players/[id].astro` con `toOutcome`).  
- **Ubicación Verificada:** `src/pages/players/[id].astro:196-249` y `src/lib/stats/types.ts:1-15`
- **Descripción y Causa Raíz:**  
  `[id].astro` define localmente `type MatchOutcome = "W" | "L" | "D"` y la función `getOutcomeConfig` a pesar de existir `Outcome` y `toOutcome` en la biblioteca de estadísticas.
- **Propuesta Técnica de Remediación:**  
  Importar el tipo y centralizar la configuración de color/icono en `src/lib/stats/outcomes.ts`.

---

#### DUP-12 — Consulta Relacional Pesada y Cálculo de Temporadas Duplicado
- **Severidad:** Media  
- **Esfuerzo:** Bajo  
- **Estado:** ✅ **Resuelto (Fase 9)** — Rama `feat/fase-9-calendario-y-optimizacion`  
- **Verificación:** `tests/unit/lib/matchesQuery.test.ts` (utilidad `extractAvailableYears` en `src/lib/utils/matchesQuery.ts` consumida en `matches.astro` y `calendar.astro`).  
- **Ubicación Verificada:**
  - `src/pages/matches.astro:28-60`
  - `src/pages/calendar.astro:21-47`
- **Descripción y Causa Raíz:**  
  Ambas páginas ejecutaban la misma consulta relacional completa a `matches` y recorrían todas las fechas para calcular el listado ordenado de años disponibles (`allYears`).
- **Propuesta Técnica de Remediación:**  
  Extraer y reutilizar `extractAvailableYears` en `src/lib/utils/matchesQuery.ts`.

---

#### DUP-13 — Código Muerto / Inactivo en Repositorio (`Dead Code`)
- **Severidad:** Baja  
- **Esfuerzo:** Bajo  
- **Ubicación Verificada:**
  - `src/components/shared/PageHeader.astro` (0 usos)
  - `src/components/features/ux/Skeleton.astro` (0 usos)
  - `src/lib/stats/sidePerformance.ts` (0 usos fuera de test)
  - `src/pages/compare.astro` (Redirección huérfana)
- **Descripción y Causa Raíz:**  
  Componentes y módulos sin consumidores reales que generan ruido y sobrecarga de mantenimiento.
- **Propuesta Técnica de Remediación:**  
  Eliminar los archivos huérfanos o adoptar formalmente `Skeleton.astro` en estados de carga.

---

#### DUP-14 — Reinvención Recurrente de Porcentajes con Protección de División por Cero
- **Severidad:** Baja  
- **Esfuerzo:** Bajo  
- **Estado:** ✅ **Resuelto (Fase 7)** - Rama `feat/fase-7-reuso-y-frontend`  
- **Verificación:** `tests/unit/lib/math.test.ts` (utilidad `calculatePercentage` con protección /0 en `src/lib/utils/math.ts` consumida en `futCard.ts` y `colorStats.ts`).  
- **Ubicación Verificada:** 10 archivos en `src/lib/` y `src/pages/` (`futCard.ts:5`, `colorStats.ts:39`, etc.)
- **Descripción y Causa Raíz:**  
  La expresión `total > 0 ? Math.round((wins / total) * 100) : 0` se escribe manualmente una y otra vez.
- **Propuesta Técnica de Remediación:**  
  Crear `calculatePercentage(value, total, decimals = 0)` en `src/lib/utils/math.ts`.

---

### R3. Rendimiento y Optimización

#### PERF-DB-01 — Ingesta No Paginada y Filtrado de Partidos en Memoria en `matches.astro`
- **Severidad:** Crítica  
- **Esfuerzo:** Medio  
- **Ubicación Verificada:** `src/pages/matches.astro:28-50, 64-85`
- **Descripción y Causa Raíz:**  
  La página descarga todos los partidos de la historia con sus uniones a `fields` y `match_players(players(nickname))` sin `.range()` ni limitación. El filtrado de fecha, sede y la paginación (`.slice(start, start + 20)`) se resuelven en la memoria de la función Serverless. Además del impacto en TTFB, el límite predeterminado de PostgREST de 1000 filas truncará silenciosamente las relaciones cuando la historia deportiva crezca.
- **Propuesta Técnica de Remediación:**  
  Delegar el filtrado y la paginación a la base de datos:
  ```typescript
  let query = supabase
    .from("matches")
    .select(`
      id, date, result, video_url, field_id,
      fields (name),
      match_players (team, players (nickname))
    `, { count: "exact" })
    .order("date", { ascending: false });

  if (filters.year) query = query.gte("date", `${filters.year}-01-01`).lte("date", `${filters.year}-12-31`);
  if (filters.field_id) query = query.eq("field_id", filters.field_id);
  if (filters.result) query = query.eq("result", filters.result);

  const start = (currentPage - 1) * MATCHES_PER_PAGE;
  query = query.range(start, start + MATCHES_PER_PAGE - 1);
  const { data: matches, count: totalMatches } = await query;
  ```

---

#### PERF-DB-02 — Combinatoria $O(K^2)$ en Node.js sobre todo el Historial en `hall-of-fame.astro`
- **Severidad:** Alta  
- **Esfuerzo:** Medio  
- **Ubicación Verificada:** `src/pages/hall-of-fame.astro:88-103, 110-171`
- **Descripción y Causa Raíz:**  
  Se descargan todos los `match_players` históricos y se ejecutan bucles anidados en JavaScript para calcular los mejores dúos de jugadores en cada solicitud HTTP, sobrecargando el CPU de la función serverless.
- **Propuesta Técnica de Remediación:**  
  Crear una vista SQL `view_top_duos` en Postgres y consultarla con `limit(5)` desde Astro:
  ```sql
  CREATE OR REPLACE VIEW view_top_duos AS
  WITH pairs AS (
    SELECT
      a.player_id AS p1_id,
      b.player_id AS p2_id,
      m.id AS match_id,
      (m.result = a.team AND m.result <> 'draw') AS win
    FROM match_players a
    JOIN match_players b ON b.match_id = a.match_id AND a.player_id < b.player_id AND a.team = b.team
    JOIN matches m ON m.id = a.match_id
  )
  SELECT
    p1_id, p2_id,
    count(*) AS matches,
    count(*) FILTER (WHERE win) AS wins,
    round(100.0 * count(*) FILTER (WHERE win) / count(*)) AS win_rate
  FROM pairs
  GROUP BY p1_id, p2_id
  HAVING count(*) >= 3
  ORDER BY win_rate DESC, matches DESC;
  ```

---

##### PERF-DB-03 — Waterfall Secuencial y Escaneo de Todo el Club en `players/[id].astro`
- **Severidad:** Alta  
- **Esfuerzo:** Medio  
- **Estado:** ✅ **Resuelto (Fase 6)** — Rama `feat/fase-6-optimizacion-ssr-y-db`
- **Verificación:** `tests/unit/pages/playerProfilePerf.test.ts` (reemplazo de escaneo de `matches` por `view_totals_yearly.select("total_matches").eq("year", currentYear).maybeSingle()`, unificación de cabeceras con `applyEdgeCache(Astro)`).
- **Ubicación Verificada:** `src/pages/players/[id].astro:55-100, 123-130, 145-149`
- **Descripción y Causa Raíz:**  
  La página ejecuta una cascada de consultas de 2 etapas (7 en paralelo y luego una secuencial con `.in("match_id", myMatchIds)`). Además, consulta `win_pct` de todos los socios del club para calcular el promedio general en JavaScript (`reduce()`).
- **Propuesta Técnica de Remediación:**  
  1. Reemplazar la cascada de compañeros/rivales consultando directamente `view_head_to_head` filtrada por `player_a_id = id`.
  2. Obtener el promedio del club mediante una función escalar o vista agregada en Postgres en lugar de descargar todo el plantel.

---

#### PERF-DB-04 — Cascada de 3 Etapas con Parámetros Masivos `.in()` en Medallas
- **Severidad:** Alta  
- **Esfuerzo:** Medio  
- **Ubicación Verificada:** `src/pages/players/[id]/badges.astro:33-38, 66-72, 77-79` y `badges/search.astro`
- **Descripción y Causa Raíz:**  
  La página espera a la etapa 1 para obtener los IDs de partidos del jugador, luego lanza la etapa 2 con un array masivo de UUIDs en `.in("match_id", ids)`, y finalmente una tercera consulta secuencial para obtener el apodo del compañero. Cada salto de red suma entre 40ms y 90ms de latencia al TTFB.
- **Propuesta Técnica de Remediación:**  
  Consolidar el cálculo de gamificación en una única función RPC `get_player_badges(p_player_id)` en PostgreSQL.

---

#### PERF-DB-05 — `await` Secuenciales No Paralelizados en Carga de Admin
- **Severidad:** Media  
- **Esfuerzo:** Bajo  
- **Estado:** ✅ **Resuelto (Fase 6)** — Rama `feat/fase-6-optimizacion-ssr-y-db`
- **Verificación:** `tests/unit/pages/adminMatchFormsPerf.test.ts` (paralelización mediante `Promise.all` en `create.astro` y `edit/[id].astro`).
- **Ubicación Verificada:**
  - `src/pages/admin/matches/create.astro:16-28`
  - `src/pages/admin/matches/edit/[id].astro:21-42`
- **Descripción y Causa Raíz:**  
  Consultas independientes (`players`, `fields`) se esperan de forma secuencial (`await p; await f;`) sumando los tiempos de respuesta.
- **Propuesta Técnica de Remediación:**  
  Usar `Promise.all([supabase.from("players")..., supabase.from("fields")...])`.

---

#### PERF-DB-06 — Consulta Redundante de Conteo Exacto en Portada
- **Severidad:** Media  
- **Esfuerzo:** Bajo  
- **Estado:** ✅ **Resuelto (Fase 6)** — Rama `feat/fase-6-optimizacion-ssr-y-db`
- **Verificación:** `tests/unit/pages/indexPerf.test.ts` (eliminación de `matches.select("id", { count: "exact", head: true })`, estado de conexión derivado de `lastMatchError || topPlayersError`).
- **Ubicación Verificada:** `src/pages/index.astro:21-26, 55`
- **Descripción y Causa Raíz:**  
  Se ejecuta `matches.select("id", { count: "exact", head: true })` únicamente para evaluar si la base de datos responde (`hasConnectionError = !!matchesCountError`), descartando el resultado del conteo.
- **Propuesta Técnica de Remediación:**  
  Eliminar la consulta si no se utiliza el número o reemplazarla por una consulta ultraligera.

---

#### PERF-DB-07 — Escaneo Completo de `match_players` y Conteo en Memoria en `teams.astro`
- **Severidad:** Media  
- **Esfuerzo:** Medio  
- **Estado:** ✅ **Resuelto (Fase 6)** — Rama `feat/fase-6-optimizacion-ssr-y-db`
- **Verificación:** `tests/unit/pages/teamsLoyaltyPerf.test.ts` (creación de vista `view_player_team_loyalty` con `security_invoker = true`, consulta de top 5 por equipo en SQL, restauración de datos de estado).
- **Ubicación Verificada:** `src/pages/teams.astro:19-35`
- **Descripción y Causa Raíz:**  
  Descarga la totalidad de filas de `match_players` para calcular los jugadores más fieles a los equipos claro y oscuro mediante mapas en memoria.
- **Propuesta Técnica de Remediación:**  
  Resolver el conteo y ordenamiento mediante agregación `GROUP BY` directamente en PostgreSQL.

---

#### PERF-DB-08 — Consulta Especulativa que Detona Segundo Query en `ranking.astro`
- **Severidad:** Media  
- **Esfuerzo:** Bajo  
- **Estado:** ✅ **Resuelto (Fase 6)** — Rama `feat/fase-6-optimizacion-ssr-y-db`
- **Verificación:** `tests/unit/pages/rankingPerf.test.ts` (resolución anticipada de temporada activa consumiendo `view_totals_yearly` y eliminación del query fallback secuencial `fallbackPlayers`).
- **Ubicación Verificada:** `src/pages/ranking.astro:51, 67-76`
- **Descripción y Causa Raíz:**  
  Consulta la temporada actual por defecto sin verificar previamente si contiene partidos disputados; si el array viene vacío, dispara una segunda consulta secuencial hacia la temporada previa.
- **Propuesta Técnica de Remediación:**  
  Obtener las temporadas disponibles con registros de forma consolidada antes de resolver la tabla.

---

#### PERF-DB-09 — Ausencia de Índices en Claves Foráneas y Fechas en PostgreSQL
- **Severidad:** Alta  
- **Esfuerzo:** Bajo  
- **Ubicación Verificada:** `supabase/migrations/20260822231446_create_stats_views_20260820.sql`
- **Descripción y Causa Raíz:**  
  Las columnas de unión frecuente `match_players(match_id)`, `match_players(player_id)`, `matches(field_id)` y el ordenamiento `matches(date DESC)` carecen de índices explícitos en las migraciones, forzando escaneos secuenciales en uniones relacionales.
- **Propuesta Técnica de Remediación:**  
  Crear los índices correspondientes en una nueva migración:
  ```sql
  CREATE INDEX IF NOT EXISTS idx_match_players_match_id ON public.match_players(match_id);
  CREATE INDEX IF NOT EXISTS idx_match_players_player_id ON public.match_players(player_id);
  CREATE INDEX IF NOT EXISTS idx_matches_field_id ON public.matches(field_id);
  CREATE INDEX IF NOT EXISTS idx_matches_date_desc ON public.matches(date DESC);
  ```

---

#### PERF-DB-10 — Vistas SQL Precalculadas No Consumidas en el Repositorio
- **Severidad:** Baja  
- **Esfuerzo:** Bajo  
- **Estado:** ✅ **Resuelto (Fase 6)** — Rama `feat/fase-6-optimizacion-ssr-y-db`
- **Verificación:** Consumo efectivo de `view_totals_yearly` en `matches.astro` (`tests/unit/pages/matchesPerf.test.ts`), `ranking.astro` (`rankingPerf.test.ts`) y `players/[id].astro` (`playerProfilePerf.test.ts`).
- **Ubicación Verificada:** `src/types/database.types.ts:163-181, 274-286` y `AGENTS.md:40`
- **Descripción y Causa Raíz:**  
  `view_totals_global`, `view_totals_yearly` y `view_match_outcomes` están declaradas en tipos y documentación pero tienen 0 consultas en la aplicación.
- **Propuesta Técnica de Remediación:**  
  Aprovecharlas en `index.astro`, `calendar.astro` y `matches.astro` para evitar recalcular totales.

---

#### PERF-SSR-01 — Ejecución Serverless en Páginas Estáticas Sin `prerender`
- **Severidad:** Baja  
- **Esfuerzo:** Bajo  
- **Estado:** ❌ **Descartado por Diseño Arquitectural**  
- **Ubicación Verificada:** `src/pages/badges.astro:1-361`, `src/pages/404.astro:1-45`, `src/pages/500.astro:1-46`
- **Descripción y Causa Raíz:**  
  Se evaluó la posibilidad de añadir `export const prerender = true` para compilar páginas estáticas a HTML fijo en build time. Sin embargo, en la arquitectura de SGSC, todas las páginas comparten `Main.astro` y `Header.astro`. El `Header` lee `Astro.locals.session` en SSR para renderizar condicionalmente el menú de usuario autenticado/administrador o el botón de login. Si una página se pre-renderiza como estática, la barra de navegación se congela en el estado anónimo para todos los visitantes, haciendo que usuarios registrados o administradores no vean su sesión activa en la navbar.
- **Decisión de Diseño:**  
  Mantener renderizado SSR (`output: "server"`) en todas las páginas para asegurar coherencia en el estado de autenticación de la navegación global.

---

#### PERF-SSR-02 — DOM Masivo por Renderizado Oculto de Todos los Partidos en `calendar.astro`
- **Severidad:** Alta  
- **Esfuerzo:** Medio  
- **Estado:** ✅ **Resuelto (Fase 9)** — Rama `feat/fase-9-calendario-y-optimizacion`  
- **Verificación:** `tests/unit/pages/calendarPerf.test.ts` (filtrado por rango de fechas `.gte("date", ...).lte("date", ...)` en `src/pages/calendar.astro`, eliminación del renderizado oculto multi-año y `applyEdgeCache(Astro)`).  
- **Ubicación Verificada:** `src/pages/calendar.astro:105-132`
- **Descripción y Causa Raíz:**  
  Para cada partido histórico de todos los años registrados, renderizaba componentes `<MatchCard />` completos dentro de contenedores `<div class="hidden">`, inflando el HTML inicial y demorando el parsing en dispositivos móviles.
- **Propuesta Técnica de Remediación:**  
  Renderizar únicamente el año activo consultado mediante rango de fechas en la base de datos y eliminando la redundancia de DOM.

---

#### PERF-SSR-03 — Evaluación Global de Auth en Rutas Públicas y Chequeo Doble en Admin
- **Severidad:** Media  
- **Esfuerzo:** Bajo  
- **Estado:** ✅ **Resuelto (Fase 6)** — Rama `feat/fase-6-optimizacion-ssr-y-db`
- **Verificación:** `tests/unit/middleware/authOptimization.test.ts` (bypass de auth para assets estáticos e imágenes, redirección inmediata de `/admin` si no hay sesión antes de `getUser()`).
- **Ubicación Verificada:** `src/middleware.ts:12-18, 23-35`
- **Descripción y Causa Raíz:**  
  `supabase.auth.getSession()` se ejecuta en cada visita pública. En rutas `/admin`, se invoca secuencialmente `getSession()` y luego `getUser()`, agregando latencia redundante.
- **Propuesta Técnica de Remediación:**  
  Omitir la llamada de autenticación en assets y evaluar la sesión de forma única y unificada.

---

#### PERF-SSR-04 — Cabeceras de Caché CDN Agresivas en Rutas Semi-Dinámicas
- **Severidad:** Media  
- **Esfuerzo:** Bajo  
- **Estado:** ✅ **Resuelto (Fase 6)** — Rama `feat/fase-6-optimizacion-ssr-y-db`
- **Verificación:** `tests/unit/lib/cache.test.ts` (calibración de TTLs predeterminados en `applyEdgeCache` a `maxAge = 30`, `sMaxAge = 60`, `stale-while-revalidate = 120`).
- **Ubicación Verificada:** `src/pages/index.astro:2-5` y `src/pages/matches.astro:2-5`
- **Descripción y Causa Raíz:**  
  El uso de `s-maxage=300` en páginas públicas puede hacer que los usuarios perciban desactualización de datos durante 5 minutos después de que un administrador registra un nuevo partido.
- **Propuesta Técnica de Remediación:**  
  Reducir `s-maxage` a 60 segundos o implementar revalidación bajo demanda mediante Server Actions o webhooks de Supabase.

---

#### PERF-SSR-05 — Prefetch Excesivo al Pasar el Cursor (`prefetchAll: true`)
- **Severidad:** Baja  
- **Esfuerzo:** Bajo  
- **Estado:** ✅ **Resuelto (Fase 6)** — Rama `feat/fase-6-optimizacion-ssr-y-db`
- **Verificación:** `tests/unit/config/prefetchConfig.test.ts` (`prefetchAll: false`, `defaultStrategy: "tap"` en `astro.config.mjs`).
- **Ubicación Verificada:** `astro.config.mjs:27-30`
- **Descripción y Causa Raíz:**  
  La configuración dispara peticiones de prefetching de rutas SSR cada vez que el usuario roza un enlace con el mouse, consumiendo ejecuciones serverless innecesarias en Vercel.
- **Propuesta Técnica de Remediación:**  
  Ajustar a `defaultStrategy: 'tap'` o limitar a enlaces clave con `data-astro-prefetch`.

---

#### PERF-ASSET-01 — Inyección Masiva de SVG Inline en Tarjetas Repetitivas
- **Severidad:** Media  
- **Esfuerzo:** Medio  
- **Estado:** ✅ **Resuelto (Fase 8)** — Rama `feat/fase-8-transaccionalidad-y-blindaje`  
- **Verificación:** `tests/unit/components/svgSprites.test.ts` (Hoja de símbolos SVG `src/components/ui/SvgSprites.astro` y átomo `<SvgIcon />` montado en `Main.astro` y consumido en `MatchCard.astro` con referencias `<svg><use href="#icon-..." /></svg>`).  
- **Ubicación Verificada:** `src/components/MatchCard.astro`, `src/components/ui/SvgSprites.astro`, `src/components/ui/SvgIcon.astro` y `src/layouts/Main.astro`
- **Descripción y Causa Raíz:**  
  El uso de `<Icon />` en listas extensas inyectaba cientos de SVGs completos idénticos dentro del mismo documento HTML, aumentando el peso de la página en decenas de kilobytes.
- **Propuesta Técnica de Remediación:**  
  Implementar un sprite SVG (`<svg><use href="#icon-id" /></svg>`) mediante `SvgSprites.astro` y el componente `SvgIcon.astro` para iconos altamente recurrentes (`wb-sunny`, `dark-mode`, `calendar-today`, `schedule`, `location-on`).

---

#### PERF-ASSET-02 — Métricas de Fuente Tipográfica Sin Override para CLS
- **Severidad:** Baja  
- **Esfuerzo:** Bajo  
- **Estado:** ✅ **Resuelto (Fase 7)** - Rama `feat/fase-7-reuso-y-frontend`  
- **Verificación:** `tests/unit/styles/fontFallback.test.ts` (`@font-face` con métricas de fallback para Sora en `src/styles/global.css` e integración en `--font-sans`).  
- **Ubicación Verificada:** `src/styles/global.css:1-13` y `src/layouts/Main.astro:64-70`
- **Descripción y Causa Raíz:**  
  La fuente primaria `Sora` no cuenta con una declaración `@font-face` de respaldo con `size-adjust` y `ascent-override`, lo que puede generar saltos de maquetación (CLS) durante la carga inicial.
- **Propuesta Técnica de Remediación:**  
  Definir métricas de fallback en CSS para igualar las proporciones de las fuentes del sistema mientras carga Sora.

---

#### PERF-BUNDLE-01 — Importación Monolítica `chart.js/auto` (203 kB JS)
- **Severidad:** Alta  
- **Esfuerzo:** Bajo  
- **Ubicación Verificada:**
  - `src/pages/players/[id].astro:1124`
  - `src/components/features/gamification/ProgressionChart.astro:34`
- **Descripción y Causa Raíz:**  
  Ambos archivos importan `import { Chart } from "chart.js/auto"`. Esto empaqueta todos los gráficos de la librería (Radares, Barras, Doughnut, Polar), produciendo un chunk en `dist/` de **202.9 kB**.
- **Propuesta Técnica de Remediación:**  
  Utilizar tree-shaking modular de Chart.js:
  ```typescript
  import {
    Chart,
    LineController,
    LineElement,
    PointElement,
    LinearScale,
    CategoryScale,
    Tooltip,
    Legend,
    Filler
  } from "chart.js";

  Chart.register(
    LineController,
    LineElement,
    PointElement,
    LinearScale,
    CategoryScale,
    Tooltip,
    Legend,
    Filler
  );
  ```
  Reduce el tamaño del bundle a ~45 kB (ahorro de ~155 kB).

---

#### PERF-BUNDLE-02 — Import Estático Ávido de `html-to-image` en Carga Inicial
- **Severidad:** Media  
- **Esfuerzo:** Bajo  
- **Ubicación Verificada:** `src/components/features/ux/ShareButtons.astro:42`
- **Descripción y Causa Raíz:**  
  Se incluye `import { toBlob } from "html-to-image"` de manera estática en el script cliente, obligando a descargar 15.2 kB adicionales al cargar la página, sin importar si el usuario comparte o no la tarjeta.
- **Propuesta Técnica de Remediación:**  
  Transformar en importación dinámica dentro del callback del evento `click`:
  ```typescript
  btn?.addEventListener("click", async () => {
    const { toBlob } = await import("html-to-image");
    const blob = await toBlob(element, { ... });
  });
  ```

---

#### PERF-BUNDLE-03 — Script No Empaquetado de 330 Líneas con JSON Serializado
- **Severidad:** Media  
- **Esfuerzo:** Medio  
- **Estado:** ✅ **Resuelto (Fase 7)** - Rama `feat/fase-7-reuso-y-frontend`  
- **Verificación:** `tests/unit/bundle/teamsBuilderClient.test.ts` (extracción a `src/lib/ux/teamsBuilderClient.ts`, script JSON `type="application/json"`, reutilización de `balanceTeams` y empaquetado Vite).  
- **Ubicación Verificada:** `src/pages/teams-builder.astro:188-518`
- **Descripción y Causa Raíz:**  
  Uso de `<script is:inline define:vars={{ playersData }}>` con 330+ líneas de lógica de balanceo de equipos en crudo y un JSON completo inyectado en el HTML, evitando la compresión y el cacheo del bundler.
- **Propuesta Técnica de Remediación:**  
  Mover la lógica a un archivo TypeScript modular empaquetable y alimentar los datos mediante atributos de datos `data-*` o una llamada fetch ligera.

---

#### PERF-BUNDLE-04 — Paquetes de Fuentes Huérfanas en Dependencias (`package.json`)
- **Severidad:** Baja  
- **Esfuerzo:** Bajo  
- **Ubicación Verificada:** `package.json:20, 22`
- **Descripción y Causa Raíz:**  
  `@fontsource-variable/roboto-mono` y `@fontsource/poppins` están declaradas como dependencias de producción pero tienen 0 importaciones en todo el proyecto.
- **Propuesta Técnica de Remediación:**  
  Desinstalarlas mediante `npm uninstall @fontsource-variable/roboto-mono @fontsource/poppins`.

---

### R4. Calidad UX/UI y Accesibilidad

#### UX-01 — Anillo de Foco Global Roto por Variable Legacy `--p` No Definida en DaisyUI 5
- **Severidad:** Crítica  
- **Esfuerzo:** Bajo  
- **Estado:** ✅ **Resuelto (Fase 1)** — Commit `451dc0f`
- **Verificación:** `tests/unit/styles/accessibility.test.ts` (valida eliminación de `--p` y uso de `var(--color-primary)`).
- **Ubicación Verificada:** `src/styles/accessibility.css:7`
- **Descripción y Causa Raíz:**  
  La regla de accesibilidad declara `outline: 2px solid oklch(var(--p))`. La variable `--p` pertenecía a DaisyUI 4; en DaisyUI 5 la variable semántica es `--color-primary`. Como `--p` no existe, la función `oklch()` falla sintácticamente y el navegador invalida toda la propiedad, dejando los elementos interactivos sin indicador visual de foco para usuarios de teclado (Violación directa de WCAG 2.4.7 Nivel AA).
- **Propuesta Técnica de Remediación:**  
  Actualizar `src/styles/accessibility.css`:
  ```css
  a:focus-visible,
  button:focus-visible,
  input:focus-visible,
  select:focus-visible,
  [role="button"]:focus-visible {
    outline: 2px solid var(--color-primary);
    outline-offset: 2px;
  }
  ```

---

#### UX-02 — Foco Invisible en Radios y Checkboxes Ocultos con `sr-only` Sin `:focus-within`
- **Severidad:** Crítica  
- **Esfuerzo:** Bajo  
- **Estado:** ✅ **Resuelto (Fase 1)** — Commit `3bd9797`
- **Verificación:** `tests/unit/components/focusWithin.test.ts` (comprueba clases `has-[:focus-visible]` en `create.astro` y `BadgeGrid.astro`).
- **Ubicación Verificada:**
  - `src/pages/admin/matches/create.astro:158-167, 185-194, 211-220`
  - `src/components/features/gamification/BadgeGrid.astro:27-31`
- **Descripción y Causa Raíz:**  
  Los selectores de resultado ("Ganó Claro", "Empate", "Ganó Oscuro") y los filtros de medallas ocultan sus inputs con `class="sr-only"` dentro de etiquetas `<label>`. Al tabular por teclado, el contenedor no tiene estilos reactivos a `:focus-within`, por lo que el usuario no tiene ninguna pista visual de qué elemento está enfocando.
- **Propuesta Técnica de Remediación:**  
  Agregar la clase Tailwind `has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary has-[:focus-visible]:ring-offset-2` a los `<label>` contenedores.

---

#### UX-03 — 90+ Radio Buttons de Convocatoria Sin `aria-label` ni Encabezados Accesibles
- **Severidad:** Alta  
- **Esfuerzo:** Bajo  
- **Estado:** ✅ **Resuelto (Fase 1)** — Commit `c8d1391`
- **Verificación:** `tests/unit/components/matchRosterA11y.test.ts` (valida encabezados `sr-only` y `aria-label` en `create.astro` y `edit/[id].astro`).
- **Ubicación Verificada:**
  - `src/pages/admin/matches/create.astro:248-265, 294-323`
  - `src/pages/admin/matches/edit/[id].astro:300-317, 347-376`
- **Descripción y Causa Raíz:**  
  En la tabla de convocatoria, las tres columnas tienen cabeceras con iconos de sol, luna y guion sin texto accesible alternativo. Además, los inputs de radio carecen de `aria-label`. Un lector de pantalla solo anuncia "Radio button none", sin indicar qué jugador se está asignando.
- **Propuesta Técnica de Remediación:**  
  1. Añadir textos descriptivos `<span class="sr-only">Equipo Claro</span>` a las cabeceras de columna.
  2. Asignar etiquetas accesibles contextualizadas a cada radio:
  ```astro
  <input
    type="radio"
    name={`player_${player.id}`}
    value="light"
    aria-label={`${player.nickname}: convocar al Equipo Claro`}
    class="radio radio-sm radio-warning"
  />
  ```

---

#### UX-04 — Touch Targets Críticos Inferiores a 44x44px en Pantallas Móviles
- **Severidad:** Alta  
- **Esfuerzo:** Bajo  
- **Ubicación Verificada:**
  - `src/pages/teams-builder.astro:81, 94` (`btn-xs btn-square`, 24x24px)
  - `src/pages/admin/matches/create.astro:298, 310, 321` (`radio-xs`, 16x16px)
  - `src/pages/admin/players/index.astro:130` (Icono de 20px sin padding)
  - `src/components/features/calendar/ContributionGraph.astro:112-126` (Días de 14x14px)
- **Descripción y Causa Raíz:**  
  Múltiples elementos interactivos en vistas de gestión móvil violan el estándar ergonómico táctil de 44x44px (WCAG 2.5.5 / 2.5.8), provocando toques accidentales y dificultades al registrar partidos desde smartphones en el campo de juego.
- **Propuesta Técnica de Remediación:**  
  Asegurar un área mínima de toque incorporando `min-h-11 min-w-11` o paddings envolventes en los botones y radios afectados.

---

#### UX-05 — Salto de Jerarquía de Títulos (`h1 -> h3`), Ausencia de `h1` Visible y Headings Erróneos
- **Severidad:** Alta  
- **Esfuerzo:** Bajo  
- **Ubicación Verificada:**
  - `src/pages/matches.astro:266-271`
  - `src/pages/players/[id].astro:444`
  - `src/pages/hall-of-fame.astro:409, 500`
- **Descripción y Causa Raíz:**  
  En `matches.astro` se salta de `h1` directamente a los `h3` internos de `MatchCard`, violando `DESIGN.md:119`. En `players/[id].astro`, el único `h1` está oculto con `sr-only` sin un título principal visible. En `hall-of-fame.astro`, los títulos `h2` se aplicaron a los apodos de los jugadores en lugar de a las categorías de los premios.
- **Propuesta Técnica de Remediación:**  
  1. En `matches.astro:267`, convertir el agrupador de temporada en `<h2>{year}</h2>`.
  2. En `players/[id].astro`, hacer visible el `<h1>{player.nickname}</h1>`.
  3. En `hall-of-fame.astro`, reestructurar los headings para que la categoría sea `<h2>` y el apodo del ganador `<h3>`.

---

#### UX-06 — Falta de Captura de Errores en Consultas, Estados Vacíos Desatendidos y `Skeleton` Inerte
- **Severidad:** Alta  
- **Esfuerzo:** Bajo  
- **Ubicación Verificada:**
  - `src/pages/awards.astro:17-27, 57-61`
  - `src/pages/admin/players/index.astro:9-16, 144`
  - `src/pages/admin/matches/index.astro:10-21, 156`
  - `src/components/features/ux/Skeleton.astro:1-69`
- **Descripción y Causa Raíz:**  
  Las consultas en páginas clave no verifican `{ error }`. Ante una caída de conexión, la vista interpreta los datos como vacíos y muestra al administrador "No hay jugadores/partidos registrados", simulando una pérdida total de datos. Por su parte, `Skeleton.astro` posee variantes completas pero tiene cero usos en el proyecto.
- **Propuesta Técnica de Remediación:**  
  1. Validar explícitamente `{ data, error }` y mostrar el componente `<ErrorRetry />` ante fallos de conexión.
  2. Implementar estados vacíos explícitos (`<EmptyState />`) en `awards.astro`.
  3. Reemplazar `alert()` nativo en `teams-builder.astro` por toasts accesibles de DaisyUI.

---

#### UX-07 — Bypass de Astro ClientRouter Mediante `window.location.href` en Filtros
- **Severidad:** Media  
- **Esfuerzo:** Bajo  
- **Ubicación Verificada:**
  - `src/pages/ranking.astro:327`
  - `src/pages/matches.astro:308`
  - `src/pages/fields.astro:186`
  - `src/pages/players/index.astro:154`
- **Descripción y Causa Raíz:**  
  Los selectores de filtro ejecutan recargas completas forzadas (`window.location.href = url.toString()`). Esto anula las transiciones de `ClientRouter` y no emite el evento `astro:before-preparation`, impidiendo que se active la barra de progreso `NavigationProgressBar.astro`.
- **Propuesta Técnica de Remediación:**  
  Sustituir por el cliente de navegación de Astro:
  ```typescript
  import { navigate } from "astro:transitions/client";
  // En eventos change de filtros:
  navigate(url.pathname + url.search);
  ```

---

#### UX-08 — Tablas con `div` Sin Roles ARIA, Desbordamiento Sin Foco Teclado y Datos Solo por Color
- **Severidad:** Media  
- **Esfuerzo:** Bajo  
- **Ubicación Verificada:**
  - `src/components/shared/TableWrapper.astro:9-13`
  - `src/pages/admin/players/index.astro:43-140`
  - `src/components/ranking/StandingsTable.astro:160-168`
  - `src/components/features/stats/RivalryTimeline.astro:20-22`
- **Descripción y Causa Raíz:**  
  Los contenedores con `overflow-x-auto` no tienen `tabindex="0"`, impidiendo que usuarios de teclado se desplacen horizontalmente. Las tablas de administración están hechas solo con `<div>` sin semántica de datos, y los puntos de racha (forma) transmiten victoria/derrota exclusivamente mediante color (Violación WCAG 1.4.1).
- **Propuesta Técnica de Remediación:**  
  1. En `TableWrapper.astro`, añadir `tabindex="0" role="region" aria-label="Tabla de datos desplazable"`.
  2. En los indicadores de racha, incorporar la letra del resultado ("V", "E", "D") o textos accesibles con `aria-label`.

---

#### UX-09 — Colores Hardcodeados de Tailwind y Fallo de Contraste en Modo Oscuro
- **Severidad:** Media  
- **Esfuerzo:** Bajo  
- **Ubicación Verificada:**
  - `src/pages/teams.astro:171, 194`
  - `src/pages/admin/matches/index.astro:115`
  - `src/pages/admin/players/index.astro:79, 88, 97`
- **Descripción y Causa Raíz:**  
  Uso de `text-slate-700` sobre fondos oscuros en el panel admin (ratio de contraste 1.34:1, muy por debajo de 4.5:1). En `teams.astro`, las tarjetas de Claros usan `bg-white` y `bg-slate-50` sin variantes oscuras, produciendo un deslumbramiento blanco al cambiar de tema.
- **Propuesta Técnica de Remediación:**  
  Reemplazar los colores fijos por tokens semánticos de DaisyUI 5 (`bg-base-100`, `text-base-content/80`, `text-info`, `text-success`).

---

#### UX-10 — Animaciones Sin `motion-reduce`, Labels `sr-only` en Login y Gestión Redundante de Tema
- **Severidad:** Baja  
- **Esfuerzo:** Bajo  
- **Ubicación Verificada:**
  - `src/pages/hall-of-fame.astro:401, 477`
  - `src/pages/login.astro:65, 90`
  - `src/styles/global.css:16-22`
  - `src/layouts/Main.astro:49, 110, 142`
- **Descripción y Causa Raíz:**  
  Animaciones `animate-bounce` que corren indefinidamente sin respetar preferencias de accesibilidad; etiquetas de formulario ocultas en login dependiendo solo de placeholders; ocultamiento global de la barra de desplazamiento en `global.css`; y presencia simultánea de `theme-change` y `.theme-controller` de DaisyUI 5.
- **Propuesta Técnica de Remediación:**  
  Añadir `motion-reduce:animate-none`, restaurar scrollbar estándar, y consolidar la gestión de tema exclusivamente mediante DaisyUI 5 nativo.

---

## 4. Matriz de Priorización (Impacto vs. Esfuerzo)

Para facilitar una toma de decisiones eficiente durante las fases de implementación posteriores, se clasifican los 58 hallazgos según su relación de retorno de inversión técnico:

```
                      ALTO IMPACTO
                           │
       CUADRANTE 1         │         CUADRANTE 2
       QUICK WINS          │    PROYECTOS ESTRATÉGICOS
                           │
  • SEC-01 (Revocar anon)  │  • SEC-03 (RBAC Middleware/RLS)
  • SEC-02 (Cache CDN)     │  • SEC-05 (Cliente SSR unificado)
  • SEC-04 (Claves Git)    │  • DUP-01 (Roster convocatorias)
  • DUP-03 (Unificar KPI)  │  • DUP-02 (Pipeline medallas)
  • DUP-04 (playerForm)    │  • DUP-06 (Preview MatchCard)
  • DUP-05 (Catálogo badge)│  • DUP-07 (Reordenar carpetas)
  • PERF-DB-09 (Índices)   │  • PERF-DB-01 (Paginación matches)
  • PERF-SSR-01 (Prerender)│  • PERF-DB-02 (Vista top duos)
  • PERF-BUNDLE-01 (Chart) │  • PERF-DB-03 (Waterfall perfil)
  • UX-01 (Anillo foco)    │  • PERF-DB-04 (Cascada medallas)
  • UX-02 (Foco sr-only)   │  • PERF-SSR-02 (DOM calendar)
  • UX-03 (Aria labels)    │
  • UX-04 (Touch targets)  │
  • UX-05 (Headings h1-h3) │
  • UX-06 (Error handling) │
───────────────────────────┼───────────────────────────
                           │
       CUADRANTE 4         │         CUADRANTE 3
      TAREAS MENORES       │   MANTENIMIENTO & DEUDA
                           │
  • SEC-06 (Env fail-fast) │  • SEC-08 (Rate limit login)
  • SEC-07 (CSRF extend)   │  • SEC-13 (RPC atómico edit)
  • SEC-09 (XSS json-ld)   │  • DUP-08 (Abstracción Chart.js)
  • SEC-10 (Error APIs)    │  • PERF-DB-07 (Loyal en DB)
  • SEC-11 (CSP/HSTS)      │  • PERF-ASSET-01 (Sprites SVG)
  • SEC-12 (Invoker DDL)   │  • PERF-BUNDLE-03 (Script teams)
  • DUP-09 (Split teams)   │
  • DUP-10 (Unwrap rel)    │
  • DUP-11 (Outcome types) │
  • DUP-12 (Años partidos) │
  • DUP-13 (Dead code)     │
  • DUP-14 (Math perc)     │
  • PERF-DB-05 (Promise.all)
  • PERF-DB-06 (Count home)│
  • PERF-DB-08 (Rank year) │
  • PERF-DB-10 (Vistas SQL)│
  • PERF-SSR-03 (Auth mid) │
  • PERF-SSR-04 (s-maxage) │
  • PERF-SSR-05 (Prefetch) │
  • PERF-ASSET-02 (Font CLS)
  • PERF-BUNDLE-02 (Share) │
  • PERF-BUNDLE-04 (Fonts) │
  • UX-07 (navigate SPA)   │
  • UX-08 (Table a11y)     │
  • UX-09 (Dark contrast)  │
  • UX-10 (Micro-UX)       │
                           │
                      BAJO IMPACTO
   BAJO ESFUERZO ──────────┴────────── ALTO ESFUERZO
```

---

## 5. Plan de Acción Sugerido por Etapas

### Fase 1: Hotfixes Inmediatos de Seguridad y Accesibilidad Crítica [COMPLETADA]
*Objetivo:* Eliminar vulnerabilidades de explotación pública y barreras de accesibilidad bloqueantes en menos de 24-48 horas.
- [x] **Revocar acceso público a `create_complete_match` (SEC-01):** Migración SQL aplicada en Supabase y commit `0111daf`.
- [x] **Corregir directivas de caché en Vercel CDN (SEC-02):** Implementado `applyEdgeCache` con `Vary: Cookie` en commit `6ec22aa`.
- [x] **Restaurar el indicador de foco accesible global (UX-01 y UX-02):** Corregido `var(--color-primary)` en commit `451dc0f` y estilos `:focus-visible` en inputs `sr-only` en commit `3bd9797`.
- [x] **Incorporar atributos de accesibilidad en formularios de partidos (UX-03):** Etiquetas `aria-label` y encabezados `sr-only` implementados en commit `c8d1391`.
- [x] **Añadir validación Fail-Fast en variables de entorno (SEC-06):** Validación fail-fast implementada en commit `e3e064b`.

### Fase 2: Optimización de Base de Datos y Refactorización Estructural [COMPLETADA]
*Objetivo:* Resolver cuellos de botella de escalabilidad en Supabase y eliminar la duplicación de código en la capa de datos.
- [x] **Creación de índices de claves foráneas y ordenamiento (PERF-DB-09):** Índices en `match_players(match_id, player_id)` y `matches(field_id, date DESC)` aplicados en Supabase y commit `9104f94`.
- [x] **Implementar vista SQL `view_top_duos` (PERF-DB-02):** Reemplazada combinatoria $O(K^2)$ en memoria por vista SQL `view_top_duos` con `security_invoker = true` en commit `8b08f6b`.
- [x] **Unificar cliente SSR en el middleware (SEC-05):** Inyección de `supabase` en `context.locals` tipado en `src/env.d.ts` y consumido en páginas admin en commit `83a0fc8`.
- [x] **Pushdown de paginación y filtros a Postgres en `matches.astro` (PERF-DB-01):** Utilidad `matchesQuery.ts` y delegación con `.range()` y conteo exacto en commit `aa8a332`.
- [x] **Extraer el componente unificado `MatchPlayerRoster.astro` (DUP-01):** Unificación de 180 líneas de convocatoria en componente reutilizable en commit `78921b8`.
- [x] **Consolidar pipeline de medallas (DUP-02 y PERF-DB-04):** Servicio `fetchPlayerBadgeData` en `src/lib/gamification/badges.ts` consumido en páginas públicas en commit `d96363e`.

### Fase 3: Modernización de UX/UI y Cumplimiento WCAG 2.1 AA [COMPLETADA]
*Objetivo:* Garantizar una experiencia móvil táctil fluida y cumplimiento total de WCAG 2.1 Nivel AA.
- [x] **Adecuar áreas táctiles móviles a un mínimo de 44x44px (UX-04):** Touch targets adaptados a `min-h-11 min-w-11` en commit `bf6ca1e`.
- [x] **Restablecer la jerarquía semántica de títulos (UX-05):** Jerarquía de encabezados y títulos de página restaurados en commit `f058081`.
- [x] **Manejo resiliente de estados de error y vacíos (UX-06):** Componentes `<ErrorRetry />`, `<EmptyState />` y alerta estilizada implementados en commit `896b472`.
- [x] **Adoptar transiciones fluidas de Astro ClientRouter (UX-07):** Transición mediante `navigate(...)` en commit `6ca2119`.
- [x] **Accesibilidad en tablas desplazables e indicadores de racha (UX-08):** Tablas accesibles por teclado y resultados visibles en texto en commit `42be5ce`.
- [x] **Normalizar tokens semánticos en modo oscuro (UX-09):** Eliminadas clases fijas de Tailwind en favor de DaisyUI 5 en commit `221b2e6`.
- [x] **Respeto a motion-reduce, etiquetas visibles y scroll estándar (UX-10):** Accesibilidad de movimiento, formularios y scroll en commit `aa4df98`.

### Fase 4: Limpieza, Reducción de Bundle y Deuda Técnica [COMPLETADA]
*Objetivo:* Optimizar el peso de los paquetes descargados por el cliente y depurar el repositorio sin comprometer la consistencia de sesión en SSR.
- [x] **Tree-shaking modular de Chart.js (PERF-BUNDLE-01):** Descartado `chart.js/auto` y registrados controladores modulares en commit `f4bbce9`.
- [x] **Carga dinámica diferida de `html-to-image` (PERF-BUNDLE-02):** Importación dinámica en click implementada en commit `e7e1f9e`.
- [x] **Unificar fuente de verdad del catálogo de medallas (DUP-05):** Catálogo unificado desde `@/lib/gamification` en SSR en commit `0decc10`.
- [x] **Depuración de código muerto y dependencias no utilizadas (DUP-13, PERF-BUNDLE-04):** Desinstaladas fuentes huérfanas y eliminados `PageHeader.astro` y `Skeleton.astro` en commit `388ca69`.
- [x] **Realineación con la convención de carpetas de `AGENTS.md` (DUP-07):** Reubicados `Header.astro` y `Footer.astro` en `src/components/global/` en commit `3a43582`.

### Fase 9: Calendario, Rango de Fechas y Reuso de Consultas [COMPLETADA]
*Objetivo:* Optimizar la transferencia HTML y la carga de datos en la vista de calendario y unificar el cálculo de temporadas.
- [x] **Reuso de cálculo de temporadas y consulta de partidos (DUP-12):** Utilidad `extractAvailableYears` en `src/lib/utils/matchesQuery.ts` reutilizada en `matches.astro` y `calendar.astro`.
- [x] **Optimización de rendering y filtrado por rango de fechas en vista de calendario (PERF-SSR-02):** Filtrado por fecha `.gte("date", ...).lte("date", ...)` en `calendar.astro`, eliminación de HTML oculto redundante y aplicación de `applyEdgeCache(Astro)`.

---

## 6. Apéndice y Verificación de Criterios de Aceptación

### 6.1 Cumplimiento de Criterios de Aceptación de ORIGINAL_REQUEST.md

- **[x] No se realizan modificaciones ni commits sobre el código fuente en esta fase:**  
  El código base en `src/`, `supabase/migrations/` y la configuración se mantienen 100% inalterados. El único artefacto creado es `AUDIT_REPORT.md` en la raíz del proyecto.
- **[x] No se realizan mutaciones destructivas en bases de datos externas:**  
  Todas las comprobaciones sobre Supabase se ejecutaron mediante inspección estática de DDL, advisors nativos y consultas de solo lectura en esquemas de información.
- **[x] Cada hallazgo cuenta con rutas relativas de archivo y números de línea verificados:**  
  Los 58 hallazgos incluyen citas exactas de archivos existentes en el árbol de trabajo y rangos de líneas validados.
- **[x] Las observaciones de seguridad detallan riesgo y mitigación concreta:**  
  Se proveen snippets ejecutables de SQL, configuración de cabeceras y código TypeScript defensivo.
- **[x] Las oportunidades de duplicación señalan qué componentes fusionar:**  
  Se especificaron las interfaces TypeScript y nombres de archivos de destino (`MatchPlayerRoster.astro`, `StatCard.astro`, `playerForm.ts`).
- **[x] Las recomendaciones de UX/UI respetan el sistema de diseño (`DESIGN.md`):**  
  Todas las propuestas de interfaz emplean tokens semánticos oficiales de DaisyUI 5 y Tailwind CSS 4.
- **[x] El informe incluye una matriz de priorización clara (Esfuerzo vs. Impacto):**  
  Se incluye el diagrama de 4 cuadrantes y el desglose de fases de implementación.

### 6.2 Comandos de Verificación Independiente del Repositorio
Para validar de forma autónoma el estado de partida de la base de código sobre la que se fundamenta este informe:

1. **Ejecución de la suite completa de pruebas unitarias:**
   ```powershell
   npm run test:run
   ```
   *Resultado actual:* 34 archivos de test ejecutados, 201 pruebas pasando satisfactoriamente.
2. **Comprobación de ausencia de `select(*)`:**
   ```powershell
   git grep "\.select(\"\*" src/
   ```
   *Resultado actual:* 0 coincidencias en páginas y componentes.
3. **Verificación del tamaño del chunk de Chart.js:**
   ```powershell
   npm run build
   Get-ChildItem dist/client/_astro/*.js | Where-Object Length -gt 150000
   ```
   *Resultado actual:* Confirma la presencia del bundle de 202.9 kB generado por `chart.js/auto`.
4. **Verificación de la regla rota de foco:**
   ```powershell
   git grep "\-\-p" src/styles/
   ```
   *Resultado actual:* Confirma la existencia solitaria de `--p` en `src/styles/accessibility.css:7`.
