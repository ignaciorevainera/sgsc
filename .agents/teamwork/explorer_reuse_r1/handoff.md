# Informe de Auditoría: Reutilización de Código y Detección de Duplicados (R2)

**Autor:** Code Reuse & Deduplication Explorer (`explorer_reuse_r1`)  
**Fecha:** 2026-09-25  
**Proyecto:** SGSC (Solo Gente Súper Comprometida)  
**Alcance:** Read-Only Audit sobre `src/components/`, `src/layouts/`, `src/pages/`, `src/lib/`  

---

## 1. Observation

A través del escaneo estático exhaustivo del árbol de código fuente en `src/`, se analizaron 57 componentes Astro, 26 páginas y endpoints API, y 40 módulos TypeScript en `src/lib/`. Se observaron las siguientes evidencias concretas y verificadas:

### 1.1 Duplicación de Tablas y Lógica de Convocatoria en Admin
- **`src/pages/admin/matches/create.astro:243-328`** y **`src/pages/admin/matches/edit/[id].astro:296-382`**:
  Ambos archivos contienen un bloque de 85 líneas que define de forma idéntica la tabla de convocatoria de jugadores: contenedor con `max-h-96 overflow-auto rounded-xl border shadow-md`, cabecera fija con columnas `Jugador`, `—`, icono de sol (`wb-sunny`), icono de luna (`dark-mode`), y mapeo iterativo de filas con `data-player-row`, apodo, badge `INV` para invitados, y tres inputs de tipo radio (`none`, `light`, `dark`).
- **`src/pages/admin/matches/create.astro:705-731`**:
  Dentro del bloque `<script>`, la función client-side para refrescar jugadores inyecta HTML vía string template (`row.innerHTML = ...`) que replica exactamente la estructura de las líneas 270-326 de Astro, duplicando la plantilla markup en JavaScript.

### 1.2 Duplicación del Pipeline de Orquestación de Medallas
- **`src/pages/badges/search.astro:38-98`** y **`src/pages/players/[id]/badges.astro:28-99`**:
  Bloque idéntico de 61 a 70 líneas en el frontmatter de ambas páginas. Ejecuta en paralelo 4 consultas a Supabase (`view_player_stats_all_time`, `view_player_stats_yearly`, `match_players` con inner join a `matches`, `players`), normaliza filas con `Array.isArray(r.match) ? r.match[0] : r.match`, genera `outcomes` con `toOutcome`, calcula `longestWin` con `computeStreaks`, `clutchWinRate` con `rollingWinRate`, `colorStats` con `computeColorStats`, ejecuta una segunda ronda de 3 consultas concurrentes (`activeCount`, `coRows`, `seasonTotal`), calcula `duoPartnerId`, y arma el payload de 17 campos para `computePlayerBadges`.
- **`src/pages/players/[id].astro:50-130`**:
  Replica 80 líneas de esta misma orquestación con variantes menores para el perfil general del jugador.

### 1.3 Redundancia Masiva en Definición del Catálogo de Medallas
- **`src/pages/badges.astro:9-48`** y **`src/lib/gamification/types.ts:1-37`**:
  `badges.astro` declara localmente `type TierKey`, `tierStyles` (objeto con 8 niveles: `bronze`, `silver`, `gold`, `platinum`, `sapphire`, `ruby`, `emerald`, `diamond`), y `tierOrder`, copiando textualmente los tipos y constantes exportados en `src/lib/gamification/types.ts` (`TIER_ORDER`, `TIER_STYLES`, `TierKey`).
- **`src/pages/badges.astro:51-240`** y **`src/lib/gamification/badges.ts:31-180`**:
  `badges.astro` re-declara manualmente en frontmatter los arrays `progressiveBadges` y `specialBadges` con nombres, iconos, métricas y umbrales, duplicando más de 180 líneas de datos ya estructurados en `PROGRESSIVE_BADGES` y `SPECIAL_BADGES`.

### 1.4 Duplicación de Componentes de Tarjetas de Estadísticas (KPI Cards) y Mapas de Color
- **`src/components/players/StatCard.astro:8-57`** y **`src/components/admin/StatCard.astro:5-30`**:
  Ambos componentes implementan tarjetas de métricas numéricas basadas en `Icon`, valor (`text-3xl font-black`), etiqueta en mayúsculas y clases semánticas de color. `players/StatCard` define su propio `colorMap` (líneas 29-55) y `admin/StatCard` define `colorClasses` (líneas 21-29).
- **`src/components/players/InfoCard.astro:18-47`**:
  Define un `colorMap` casi idéntico al de `players/StatCard.astro`.
- **`src/components/admin/ActionCard.astro:22-51`**:
  Vuelve a definir otro mapa `colorClasses` para tarjetas de navegación con variantes base y hover.
- **`src/pages/index.astro:228-260`**:
  Re-implementa manualmente tarjetas de navegación de características con atributos equivalentes a `ActionCard.astro`.

### 1.5 Previsualización de Partidos Duplicando `MatchCard.astro`
- **`src/pages/admin/matches/create.astro:359-438`** y **`src/components/MatchCard.astro:33-128`**:
  El diálogo modal `#preview_modal` en `create.astro` replica la estructura JSX completa de `MatchCard`: cabecera con iconos `calendar-today` y `location-on`, badge de resultado, cajas gemelas para Equipo Claro (sol, `bg-slate-100`) y Equipo Oscuro (luna, `bg-slate-800`), e indicadores de ganador con `ring-emerald-400`.
- **`src/pages/admin/matches/create.astro:523-633`**:
  En el bloque `<script>`, 110 líneas de código imperativo manipulan manualmente 15 elementos del DOM, incluyendo la creación de nodos `span` para imitar el componente `PlayerBadge.astro` (`document.createElement("span")` con clases hardcodeadas).

### 1.6 Bipass de Utilidad Existente y Duplicación de Parsing en Formularios Admin
- **`src/lib/utils/playerForm.ts:8-31`**:
  Existe la función `parsePlayerFormData(formData: FormData): PlayerFormData` con tipado estricto y validación Zod vía `playerSchema`.
- **`src/pages/admin/players/create.astro:16-45`** y **`src/pages/admin/players/edit/[id].astro:31-74`**:
  Ninguna de las dos páginas importa `parsePlayerFormData`. Ambas declaran manualmente el mismo tipo `formValues`, extraen campos con múltiples llamadas a `formData.get()`, procesan manualmente `rawFoot` (`rawFoot === "right" || ...`) y `is_guest`, y ejecutan la validación Zod de forma duplicada.
- **`src/components/admin/PlayerFormFields.astro:63-82`** y **`src/pages/admin/matches/edit/[id].astro:259-276`**:
  Ambos archivos duplican el patrón de markup para un campo de entrada con botón para limpiar valor: `<div class="flex ..."><input ... /><button type="button" data-clear-field="...">✕</button></div>`.

### 1.7 Duplicación del Ciclo de Vida y Montaje de Chart.js
- **`src/pages/players/[id].astro:1123-1241`** y **`src/components/features/gamification/ProgressionChart.astro:33-121`**:
  Ambos archivos importan Chart.js, configuran `Chart.defaults.font.family = CHART_FONT`, construyen un gradiente idéntico en Canvas (`createLinearGradient`, `withAlpha(theme.secondary, 0.05)`, etc.), mantienen una caché de instancias `charts = new Map<HTMLCanvasElement, Chart>()`, y suscriben un callback a `onThemeChange` que destruye y reconstruye los gráficos.

### 1.8 Lógica Duplicada de Separación de Equipos y Ordenamiento
- **`src/components/MatchCard.astro:16-30`**, **`src/lib/utils/calendarGraph.ts:47-54`**, y **`src/pages/admin/matches/create.astro:504-515`**:
  En los tres lugares se itera sobre `match_players`, se filtra por `team === "light"` o `"dark"`, se extrae el apodo del jugador y se ejecuta un ordenamiento alfabético inline. Mientras tanto, `src/lib/utils/matchPlayerList.ts:18-30` cuenta con `comparePlayers` y `sortPlayers` que no son aprovechados en estos puntos.

### 1.9 Desempaquetado Inline de Relaciones Supabase (Array vs Objeto)
- Se detectó el patrón ternario `Array.isArray(x) ? x[0] : x` repetido en al menos 8 archivos:
  - `src/pages/players/[id].astro:113, 158`
  - `src/pages/players/[id]/badges.astro:48`
  - `src/pages/badges/search.astro:49`
  - `src/pages/teams.astro:31`
  - `src/pages/hall-of-fame.astro:117, 119`
  - `src/pages/api/search.ts:48`
  - `src/lib/utils/headToHead.ts:40, 53`
  - `src/lib/utils/colorStats.ts:18`

### 1.10 Reinvención de Cálculos de Porcentajes y Tasa de Victorias
- La operación `total > 0 ? Math.round((wins / total) * 100) : 0` se repite con pequeñas variaciones en 10 archivos:
  - `src/lib/players/futCard.ts:5-8`
  - `src/lib/utils/colorStats.ts:39`
  - `src/lib/stats/sidePerformance.ts:28, 32`
  - `src/lib/stats/synergy.ts:35`
  - `src/lib/stats/temporal.ts:33`
  - `src/components/features/calendar/YearStats.astro:33, 43, 53`
  - `src/pages/players/[id].astro:167, 169`
  - `src/pages/hall-of-fame.astro:179`
  - `src/lib/stats/consistency.ts:11`
  - `src/lib/stats/comeback.ts:13`

### 1.11 Redefinición de Tipos y Configuración de Resultados de Partido
- **`src/pages/players/[id].astro:196-249`**:
  Declara `type MatchOutcome = "W" | "L" | "D"` y la función `getOutcomeConfig` con etiquetas, colores e iconos, a pesar de que `src/lib/stats/types.ts:1-15` ya define `Outcome` y `toOutcome(team, result)`.
- Mapeos de clases para resultados (Claro vs Oscuro vs Empate) se reimplementan en `MatchCard.astro:64-80`, `ResultStats.astro:14-34`, `StreakBadge.astro:11-25`, `StandingsTable.astro:7-18`, y `create.astro:576-609`.

### 1.12 Componentes y Utilidades Huérfanas (Dead Code)
- **`src/components/shared/PageHeader.astro`**: 48 líneas de componente sin una sola importación ni uso en todo el repositorio.
- **`src/components/features/ux/Skeleton.astro`**: 69 líneas con variantes (`card`, `table-row`, `list-item`, `text`) con 0 usos en la aplicación.
- **`src/lib/stats/sidePerformance.ts`**: 41 líneas con `computeSidePerformance` con 0 referencias fuera de su test unitario; en su lugar la app utiliza `colorStats.ts`.
- **`src/pages/compare.astro`**: Redirección 301 de 6 líneas; el componente asociado `src/components/compare/ComparisonRow.astro` permanece bajo `components/compare/` aun cuando la ruta activa es `/versus`.

### 1.13 Incumplimiento de la Convención de Carpetas de Componentes (AGENTS.md)
- `AGENTS.md` estipula: `Component dirs: global/ (header/footer), ui/ (atoms), sections/ (blocks), features/<name>/ (domain)`.
- Estado real:
  - No existe el directorio `src/components/global/` (`Header.astro` y `Footer.astro` están en `shared/`).
  - `src/components/ui/` contiene un único archivo (`SearchInput.astro`). Componentes atómicos (`Avatar.astro`, `PlayerBadge.astro`, `ResultStats.astro`, `Alert.astro`, `Card.astro`, `Title.astro`, `SectionTitle.astro`, `TableWrapper.astro`, `EmptyState.astro`, `Pagination.astro`, `Breadcrumb.astro`, `Skeleton.astro`) están dispersos entre la raíz de `components/`, `shared/` y `features/ux/`.
  - Módulos de dominio (`admin/`, `compare/`, `index/`, `players/`, `ranking/`, `teams/`) cuelgan directamente de `src/components/` en lugar de estar agrupados bajo `src/components/features/`.

### 1.14 Duplicación de Consulta Masiva de Partidos y Extracción de Años
- **`src/pages/matches.astro:28-60`** y **`src/pages/calendar.astro:21-47`**:
  Ambas páginas ejecutan la misma consulta relacional completa a `matches` (con `fields(name)` y `match_players(team, players(nickname))`) y luego iteran sobre todas las fechas para calcular el listado ordenado de años únicos (`allYears`).
  Además, las vistas SQL precalculadas `view_totals_global`, `view_totals_yearly` y `view_match_outcomes` nunca son consumidas en `src/`, forzando a JavaScript a recalcular totales en cada solicitud SSR.

---

## 2. Logic Chain

1. **De 1.1 (Convocatoria en Admin):**
   Tanto `create.astro` como `edit/[id].astro` necesitan presentar al administrador la lista de socios/invitados con opciones de asignación de equipo. Al no existir un componente dedicado (`MatchPlayerRoster.astro`), se copió y pegó la tabla completa. Cualquier ajuste visual o de accesibilidad (por ejemplo, soporte de teclado en radios o columnas responsive) requerirá modificar ambos archivos y además el script de generación dinámica en cliente, aumentando exponencialmente el riesgo de desincronización y regresiones.

2. **De 1.2 y 1.6 (Orquestación de Datos y Formularios):**
   La lógica de negocio para consolidar métricas de medallas y procesar formularios de jugadores fue desarrollada inicialmente de forma desacoplada en `src/lib/`, pero al implementar las páginas no se consumió la abstracción (`parsePlayerFormData` en `playerForm.ts` quedó huérfana y `fetchPlayerBadgeMetrics` nunca se extrajo). Como consecuencia, los controladores SSR contienen decenas de líneas de código repetitivo de acceso a datos y manejo de excepciones que dificultan su mantenimiento y testing unitario.

3. **De 1.3 (Catálogo de Medallas en `badges.astro`):**
   Al construir la página pública `badges.astro`, se duplicaron en el frontmatter todas las estructuras de datos que ya estaban tipadas y testeadas en `src/lib/gamification/badges.ts` y `types.ts`. Si se agrega una nueva medalla o se modifica un umbral de nivel, los cambios reflejados en el motor de cálculo no impactarán en la página pública salvo que se edite manualmente el archivo duplicado.

4. **De 1.4 y 1.11 (Proliferación de Tarjetas y Mapas de Color):**
   La falta de un átomo unificado `StatCard` en `src/components/ui/` obligó a que cada módulo (`players/`, `admin/`, `calendar/`, `index/`) diseñara su propia tarjeta y su propio diccionario de colores Tailwind/DaisyUI. Esto viola el principio de diseño semántico del proyecto y genera inconsistencias visuales sutiles (opacidades, bordes y paddings dispares).

5. **De 1.5 y 1.7 (DOM Client-Side e Integraciones de Librerías):**
   En lugar de reutilizar componentes declarativos o abstraer envoltorios para Chart.js y previews de partidos, las páginas Astro recurrieron a manipulación directa del DOM con scripts en línea de más de 100 líneas. Esto incrementa el peso del bundle del cliente y duplica lógica entre Astro (SSR) y JavaScript (CSR).

6. **De 1.12 y 1.13 (Arquitectura y Dead Code):**
   La divergencia respecto a las convenciones de `AGENTS.md` dificulta la navegación del proyecto por nuevos desarrolladores o agentes de IA. La existencia de código muerto (`PageHeader`, `Skeleton`, `sidePerformance.ts`) añade ruido cognitivo sin aportar valor al usuario final.

---

## 3. Matriz de Hallazgos Clasificados

| ID | Categoría | Severidad | Archivos Afectados | Líneas Afectadas | Título / Oportunidad de Reutilización |
|---|---|---|---|---|---|
| **DUP-01** | Componentes UI | **Crítica** | `src/pages/admin/matches/create.astro`<br>`src/pages/admin/matches/edit/[id].astro` | `create.astro:243-328, 705-731`<br>`edit/[id].astro:296-382` | Tabla de Convocatoria de Jugadores duplicada en páginas admin de partidos |
| **DUP-02** | Lógica de Datos | **Crítica** | `src/pages/badges/search.astro`<br>`src/pages/players/[id]/badges.astro`<br>`src/pages/players/[id].astro` | `search.astro:38-98`<br>`badges.astro:28-99`<br>`[id].astro:50-130` | Pipeline de 70 líneas de orquestación de métricas de medallas duplicado |
| **DUP-03** | Componentes UI | **Alta** | `src/components/players/StatCard.astro`<br>`src/components/admin/StatCard.astro`<br>`src/components/players/InfoCard.astro`<br>`src/components/admin/ActionCard.astro` | `StatCard:8-57`<br>`admin/StatCard:5-30`<br>`InfoCard:18-47`<br>`ActionCard:22-51` | Fragmentación de tarjetas KPI y duplicación de mapas de colores semánticos |
| **DUP-04** | Lógica & Forms | **Alta** | `src/pages/admin/players/create.astro`<br>`src/pages/admin/players/edit/[id].astro`<br>`src/lib/utils/playerForm.ts` | `create.astro:16-45`<br>`edit/[id].astro:31-74`<br>`playerForm.ts:8-31` | Parsing y sanitización de formularios admin duplicado; utilidad `playerForm.ts` ignorada |
| **DUP-05** | Datos & Config | **Alta** | `src/pages/badges.astro`<br>`src/lib/gamification/badges.ts`<br>`src/lib/gamification/types.ts` | `badges.astro:9-48, 51-240`<br>`types.ts:1-37`<br>`badges.ts:31-180` | Duplicación masiva del catálogo de medallas y estilos de rangos en frontmatter |
| **DUP-06** | Componentes UI | **Alta** | `src/pages/admin/matches/create.astro`<br>`src/components/MatchCard.astro` | `create.astro:359-438, 523-633`<br>`MatchCard.astro:33-128` | Previsualización de partido en modal recrea markup y estilos de `MatchCard` en JS cliente |
| **DUP-07** | Arquitectura | **Alta** | `src/components/*` | Árbol completo de componentes | Incumplimiento de la estructura de directorios de componentes estipulada en `AGENTS.md` |
| **DUP-08** | Client Scripts | **Media** | `src/pages/players/[id].astro`<br>`src/components/features/gamification/ProgressionChart.astro` | `[id].astro:1123-1241`<br>`ProgressionChart:33-121` | Duplicación del ciclo de vida, gradientes y escucha de tema para gráficos Chart.js |
| **DUP-09** | Utilidades TS | **Media** | `src/components/MatchCard.astro`<br>`src/lib/utils/calendarGraph.ts`<br>`src/pages/admin/matches/create.astro`<br>`src/lib/utils/matchPlayerList.ts` | `MatchCard:16-30`<br>`calendarGraph:47-54`<br>`create.astro:504-515`<br>`matchPlayerList:18-30` | Lógica de división de equipos y ordenamiento de jugadores repetida inline |
| **DUP-10** | Utilidades TS | **Media** | 8 archivos en `src/pages/` y `src/lib/` | Ver sección 1.9 | Desempaquetado defensivo de relaciones de Supabase (`Array.isArray ? [0] : x`) repetido |
| **DUP-11** | Tipos & Tokens | **Media** | `src/pages/players/[id].astro`<br>`src/lib/stats/types.ts`<br>`src/components/MatchCard.astro` | `[id].astro:196-249`<br>`types.ts:1-15`<br>`MatchCard:64-80` | Redefinición local de tipos `Outcome` y estilización dispersa de resultados |
| **DUP-12** | Consultas DB | **Media** | `src/pages/matches.astro`<br>`src/pages/calendar.astro`<br>`src/pages/index.astro` | `matches.astro:28-60`<br>`calendar.astro:21-47`<br>`index.astro:27-43` | Consulta relacional profunda a `matches` y cálculo de años de temporada duplicados |
| **DUP-13** | Deuda Técnica | **Media** | `src/components/shared/PageHeader.astro`<br>`src/components/features/ux/Skeleton.astro`<br>`src/lib/stats/sidePerformance.ts`<br>`src/pages/compare.astro` | Totalidad de los 4 archivos | Código huérfano / inactivo sin consumidores en la aplicación |
| **DUP-14** | Utilidades Math | **Baja** | 10 archivos en `src/lib/` y `src/pages/` | Ver sección 1.10 | Reinvención recurrente de cálculo de porcentajes con protección de división por cero |

---

## 4. Deep-Dive de Hallazgos y Propuestas de Refactorización

### DUP-01: Tabla de Convocatoria en Admin Matches
- **Archivos:** `src/pages/admin/matches/create.astro` (líneas 243-328), `src/pages/admin/matches/edit/[id].astro` (líneas 296-382).
- **Problema:** Mismo bloque de tabla sticky con radio buttons por cada jugador (none, light, dark). En `create.astro` además hay 30 líneas de JS inyectando esa misma fila dinámicamente.
- **Propuesta de Arquitectura:**
  Crear el componente `src/components/features/admin/MatchPlayerRoster.astro` que reciba:
  ```ts
  interface Props {
    players: Array<{ id: string; nickname: string; is_guest: boolean | null }>;
    lightIds?: string[];
    darkIds?: string[];
    showSearch?: boolean;
  }
  ```
  Encapsula el buscador `PlayerSearchBar`, el contenedor con scroll, la cabecera sticky y las filas de jugadores. En `create.astro` y `edit/[id].astro`, reemplazar las 85 líneas por una única invocación:
  ```astro
  <MatchPlayerRoster players={players} lightIds={lightIds} darkIds={darkIds} />
  ```

### DUP-02: Pipeline de Métricas de Medallas
- **Archivos:** `src/pages/badges/search.astro` (líneas 38-98), `src/pages/players/[id]/badges.astro` (líneas 28-99).
- **Problema:** Más de 60 líneas que ejecutan las mismas 7 consultas a Supabase y transformaciones estadísticas antes de invocar `computePlayerBadges`.
- **Propuesta de Arquitectura:**
  Crear la función `fetchPlayerBadgeMetrics` en `src/lib/gamification/badges.ts` (o `src/lib/gamification/service.ts`):
  ```ts
  export async function fetchPlayerBadgeMetrics(
    supabase: SupabaseClient,
    playerId: string,
  ): Promise<{ badges: PlayerBadgeResult; nickname: string } | null>
  ```
  Ambas páginas reducen su frontmatter a:
  ```ts
  const badgeData = await fetchPlayerBadgeMetrics(supabase, playerId);
  if (!badgeData) return Astro.redirect("/players");
  ```
  Se eliminan ~130 líneas de código duplicado en páginas públicas.

### DUP-03: Unificación de Tarjetas KPI (`StatCard`)
- **Archivos:** `src/components/players/StatCard.astro`, `src/components/admin/StatCard.astro`, `src/components/players/InfoCard.astro`, `src/components/admin/ActionCard.astro`.
- **Problema:** Dos implementaciones de `StatCard` con APIs casi idénticas pero incompatibles y 4 mapas de color independientes.
- **Propuesta de Arquitectura:**
  Crear un único átomo `src/components/ui/StatCard.astro`:
  ```ts
  interface Props {
    value: number | string;
    label: string;
    icon: string;
    color?: "primary" | "secondary" | "accent" | "info" | "success" | "warning" | "error" | "neutral";
    percentage?: number;
    variant?: "badge" | "icon-boxed" | "compact";
    class?: string;
  }
  ```
  Centralizar el mapa de colores en `src/lib/ux/themeColors.ts` utilizando las clases semánticas oficiales de DaisyUI (`text-primary`, `bg-primary/10`, etc.). Deprecar los archivos específicos en `players/` y `admin/`.

### DUP-04: Centralización de Formularios Admin y Bipass de `playerForm.ts`
- **Archivos:** `src/pages/admin/players/create.astro`, `src/pages/admin/players/edit/[id].astro`, `src/lib/utils/playerForm.ts`.
- **Problema:** Código de extracción y validación repetido en ambas páginas; `parsePlayerFormData` existe en `src/lib/utils/playerForm.ts` pero está completamente en desuso.
- **Propuesta de Arquitectura:**
  1. Conectar `parsePlayerFormData` en `create.astro` y `edit/[id].astro`.
  2. Extraer un átomo `src/components/ui/ClearableInput.astro` para campos de texto/URL con botón para resetear a null:
     ```astro
     <ClearableInput name="first_name" label="Nombre" value={values.first_name} error={errors.first_name} />
     ```

### DUP-05: Sincronización del Catálogo de Medallas en `badges.astro`
- **Archivos:** `src/pages/badges.astro`, `src/lib/gamification/badges.ts`, `src/lib/gamification/types.ts`.
- **Problema:** Copia textual de tipos, estilos de rangos y catálogo de medallas en el frontmatter de la página.
- **Propuesta de Arquitectura:**
  En `src/pages/badges.astro`, eliminar las líneas 9-240 de constantes manuales y reemplazarlas por:
  ```ts
  import {
    PROGRESSIVE_BADGES,
    SPECIAL_BADGES,
  } from "@/lib/gamification/badges";
  import {
    TIER_STYLES,
    TIER_ORDER,
    type TierKey,
  } from "@/lib/gamification/types";
  ```
  Esto reduce 230 líneas en el archivo y asegura una única fuente de verdad (Single Source of Truth) para la gamificación.

### DUP-06: Previsualización de Partidos en Admin
- **Archivos:** `src/pages/admin/matches/create.astro` (líneas 359-438, 523-633), `src/components/MatchCard.astro`.
- **Problema:** Modal HTML copia la maqueta de `MatchCard` y script de cliente manipula estilos y crea badges mediante strings de clases hardcodeadas.
- **Propuesta de Arquitectura:**
  Reutilizar `src/components/MatchCard.astro` para renderizar el contenedor estático en SSR con placeholders, o crear un componente cliente liviano `<match-preview>` que aplique datos reactivos a los slots visuales sin reescribir 110 líneas de lógica DOM imperativa.

### DUP-07: Realineación con AGENTS.md
- **Problema:** Incumplimiento de la estructura `global/`, `ui/`, `sections/`, `features/<name>/`.
- **Plan de Migración:**
  1. Mover `src/components/shared/Header.astro` y `Footer.astro` a `src/components/global/`.
  2. Consolidar componentes atómicos en `src/components/ui/`: `Avatar.astro`, `Alert.astro`, `Card.astro`, `StatCard.astro`, `ActionCard.astro`, `Title.astro`, `SectionTitle.astro`, `TableWrapper.astro`, `SearchInput.astro`, `Pagination.astro`, `Breadcrumb.astro`, `EmptyState.astro`.
  3. Reubicar directorios de dominio dentro de `src/components/features/`: `features/admin/`, `features/players/`, `features/matches/`, `features/ranking/`, `features/teams/`, `features/versus/`.
  4. Actualizar alias `@components/` y referencias de importación en páginas.

### DUP-08: Abstracción de Ciclo de Vida para Chart.js
- **Archivos:** `src/pages/players/[id].astro` (líneas 1123-1241), `src/components/features/gamification/ProgressionChart.astro` (líneas 33-121).
- **Propuesta de Arquitectura:**
  Extender `src/lib/ux/chartTheme.ts` con funciones de utilidad reutilizables:
  - `createChartGradient(ctx, chartArea, colorHex, alphaStart, alphaEnd)`
  - `createThemeAwareChart(canvas, configFactory): Chart`
  Esto elimina la duplicación del registro de tema, la limpieza en desconexión y la creación matemática de gradientes.

### DUP-09: Utilidad Central para División de Equipos
- **Archivos:** `MatchCard.astro`, `calendarGraph.ts`, `create.astro`, `edit/[id].astro`.
- **Propuesta de Arquitectura:**
  Agregar en `src/lib/utils/matchPlayerList.ts`:
  ```ts
  export function splitMatchTeams(
    matchPlayers: Array<{ team: string; players?: { nickname: string } | null }>
  ): { light: string[]; dark: string[] } {
    return {
      light: matchPlayers.filter((mp) => mp.team === "light").map((mp) => mp.players?.nickname ?? "Jugador").sort((a, b) => a.localeCompare(b, "es")),
      dark: matchPlayers.filter((mp) => mp.team === "dark").map((mp) => mp.players?.nickname ?? "Jugador").sort((a, b) => a.localeCompare(b, "es")),
    };
  }
  ```

### DUP-10: Helper de Desempaquetado para Relaciones PostgREST
- **Propuesta de Arquitectura:**
  Agregar en `src/lib/supabase.ts`:
  ```ts
  export function unwrapRelation<T>(val: T | T[] | null | undefined): T | null {
    if (!val) return null;
    return Array.isArray(val) ? (val[0] ?? null) : val;
  }
  ```
  Permite reemplazar 8 ternarios en `players/[id].astro`, `search.ts`, `badges.astro`, etc., con una llamada tipada y segura.

---

## 5. Caveats

- **Modo Estrictamente Read-Only:** En cumplimiento de las restricciones del proyecto y del sistema, no se aplicó ningún cambio de código durante esta fase. Todas las observaciones corresponden al estado actual del repositorio.
- **Riesgo en Pruebas Unitarias al Mover Archivos:** Como se demostró en la ejecución de Vitest (34 archivos de test, 201 pruebas pasando), varios tests importan módulos directamente desde `src/lib/` y `src/components/`. Cualquier reorganización de directorios (DUP-07) debe actualizar paralelamente las rutas de importación en `tests/unit/`.
- **Comportamiento Client-Side:** Los scripts dentro de las etiquetas `<script>` en componentes Astro operan en el contexto del navegador. La refactorización de scripts en `create.astro` y `ProgressionChart.astro` requiere preservar intactos los selectores de datos (`data-*`) para no romper eventos de DOM.

---

## 6. Conclusion

La auditoría de reutilización y duplicación confirma que el proyecto SGSC cuenta con una base sólida de utilidades bien diseñadas en `src/lib/`, pero sufre de un fenómeno recurrente de **desconexión entre abstracciones existentes e implementación en páginas**. En particular:
1. Las páginas administrativas reinventan interfaces de convocatoria y validación de formularios en lugar de consumir componentes y utilidades (`playerForm.ts`) ya presentes en el repositorio.
2. Las páginas de medallas y perfiles duplican tuberías complejas de consultas SQL y cálculos estadísticos de hasta 70 líneas que debieron encapsularse a nivel de servicio.
3. Se detectaron 4 módulos y componentes huérfanos que acumulan más de 150 líneas de código muerto (`PageHeader`, `Skeleton`, `sidePerformance.ts`, `compare.astro`).
4. La distribución física de componentes no respeta la jerarquía modular definida en `AGENTS.md`.

La implementación de las 14 soluciones propuestas eliminará más de 650 líneas de código duplicado, consolidará una única fuente de verdad para la lógica de dominio y el sistema de diseño, y reducirá significativamente la probabilidad de bugs en futuras evoluciones.

---

## 7. Verification Method

Para verificar independientemente la exactitud de los hallazgos y validar la integridad del código tras las eventuales refactorizaciones:

1. **Verificación de Rutas y Líneas Citadas:**
   Inspeccionar directamente los archivos utilizando la herramienta `view_file` en las líneas especificadas:
   - `src/pages/admin/matches/create.astro:243-328` vs `src/pages/admin/matches/edit/[id].astro:296-382` (Convocatoria)
   - `src/pages/badges/search.astro:38-98` vs `src/pages/players/[id]/badges.astro:28-99` (Orquestación medallas)
   - `src/pages/badges.astro:9-48, 51-240` vs `src/lib/gamification/badges.ts:31-180` (Catálogo de medallas)
   - `src/components/players/StatCard.astro:28-56` vs `src/components/admin/StatCard.astro:21-29` (Color maps)

2. **Verificación de Usos Nulos (Dead Code):**
   Ejecutar búsquedas en el repositorio para confirmar que los componentes huérfanos carecen de importaciones:
   ```powershell
   git grep "PageHeader"
   git grep "Skeleton"
   git grep "computeSidePerformance"
   ```

3. **Ejecución de Suite de Tests:**
   Validar que la base de código actual pase todos sus tests:
   ```powershell
   npm run test:run
   ```
   *Resultado esperado:* 34 test files pasando, 201 tests exitosos. Cualquier refactorización futura debe mantener o superar este umbral de pruebas.
