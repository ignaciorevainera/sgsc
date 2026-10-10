# Technology Stack

## Core Architecture
- Framework: Astro 6/7 (output server, SSR con `@astrojs/vercel`)
- Styling: Tailwind CSS 4 + DaisyUI 5
- Database & Auth: Supabase (Postgres) con `@supabase/ssr` y `@supabase/supabase-js`
- Client Navigation: Astro ClientRouter (`astro:transitions/client`)
- Iconography: `astro-icon` con paquete `material-symbols`
- Typography: `@fontsource-variable/sora`, `@fontsource-variable/roboto-mono`
- Testing: Vitest (unit testing) y Playwright (E2E)
- Deployment: Vercel con `@vercel/analytics`

## Architectural Invariants
- Separación de clientes Supabase: browser client directo vs SSR context client (`createAstroSupabase`).
- Explicit columns en consultas a base de datos (nunca `select('*')` en vistas públicas).
- Eventos de página compatibles con Astro ClientRouter (`astro:page-load` en scripts interactivos).
- Auditoría inmutable en PostgreSQL mediante triggers `SECURITY DEFINER` sobre entidades administrativas con diffs JSONB.

