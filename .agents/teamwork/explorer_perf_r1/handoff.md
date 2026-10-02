# Performance & Optimization Audit Report (R3)

- **Date:** 2026-09-25T22:54:00Z
- **Auditor:** Performance & Optimization Explorer (Archetype: `teamwork_preview_explorer`)
- **Working Directory:** `e:\Dev\proyectos\sgsc\.agents\teamwork\explorer_perf_r1\`
- **Project Root:** `e:\Dev\proyectos\sgsc\`
- **Target Deliverable:** `handoff.md` (Integrates into `AUDIT_REPORT.md` / Requirement R3)

---

## Executive Summary: Performance Profile & Bottlenecks

SGSC is an Astro 7 (`output: 'server'`) application deployed on Vercel using `@astrojs/vercel` and backed by Supabase PostgreSQL consumed over PostgREST HTTP (`@supabase/ssr` / `supabase-js`).

While recent refactoring decoupled `Main.astro` from database queries on initial layout render (via `/api/search`), a comprehensive audit of the remaining codebase reveals significant performance bottlenecks:

1. **Database & Data Fetching:**
   - **Compliance check:** The codebase **strictly adheres** to the `AGENTS.md` rule: *"never select(*) in pages — always explicit columns"*. Zero wildcard `select(*)` calls exist.
   - **In-Memory Querying Anti-pattern:** Multiple pages (most critically `matches.astro` and `teams.astro`) fetch entire unpaginated tables over HTTP and perform filtering (`year`, `from`, `to`, `field_id`, `result`), aggregation, and pagination (`.slice(start, start + 20)`) in JavaScript memory on the SSR server. This violates database delegation principles and risks hitting PostgREST's default 1000-row limit.
   - **Query Waterfalls:** `players/[id].astro`, `players/[id]/badges.astro`, and `badges/search.astro` execute multi-stage waterfalls (up to 3 sequential roundtrips) passing oversized arrays of UUIDs (`.in("match_id", myMatchIds)`).
   - **Missing Indexes:** PostgreSQL foreign keys (`match_players.match_id`, `match_players.player_id`, `matches.field_id`) and frequent filter columns (`matches.date`) lack explicit indexes in migrations, triggering sequential scans on heavy joins.
2. **SSR & Server-side Efficiency:**
   - **Unnecessary Serverless Functions:** 100% of pages are dynamic SSR by default. Completely static pages with zero dynamic data (`badges.astro`, `404.astro`) lack `export const prerender = true`, invoking Vercel Serverless Functions on every visit.
   - **DOM Bloat:** `calendar.astro` renders `MatchCard` components for every single match across all club years into hidden HTML containers (`class="hidden"`), transmitting thousands of unnecessary DOM nodes.
   - **Middleware Overhead:** `src/middleware.ts` invokes `supabase.auth.getSession()` on every request, including unauthenticated public visits, and makes duplicate auth calls on `/admin`.
3. **Asset & Bundle Optimization:**
   - **Chart.js Bloat:** `chart.js/auto` is imported in `players/[id].astro` and `ProgressionChart.astro`, bundling **202.9 kB** of client-side JS containing unused chart engines (Radar, Doughnut, Bubble, etc.).
   - **Static Import of Heavy Libraries:** `html-to-image` is statically imported in `ShareButtons.astro`, downloading image capture code during initial page load even if never used.
   - **Dead Dependencies:** `@fontsource-variable/roboto-mono` and `@fontsource/poppins` are installed in `package.json` but never imported anywhere.

---

## 1. Observation

Direct observations verified against file paths and exact line numbers:

### Database & Queries
- `src/pages/matches.astro:28-50`: Queries all historical matches with joins to `fields` and `match_players(players(nickname))` ordered by date without `limit()` or `.range()`. Lines 64-85 perform date filtering, field filtering, result filtering, and pagination (`filtered.slice(start, start + MATCHES_PER_PAGE)`) in Node.js/SSR memory.
- `src/pages/hall-of-fame.astro:88-103`: Awaits `match_players` with joins to `players` and `matches` for all history. Lines 110-171 execute nested `for (let i = 0; i < val.players.length; i++) for (let j = i + 1; j < ...)` loops in JavaScript to compute duo win rates, bypassing existing SQL view capabilities (`view_head_to_head`).
- `src/pages/players/[id].astro:55-100`: Executes 7 parallel queries. Line 73 executes `supabase.from("view_player_stats_all_time").select("win_pct")` (fetching every player in the club), and lines 145-149 compute `clubAverageWinPct` via `allStats.reduce(...) / allStats.length`. Lines 123-130 execute an 8th sequential query to `match_players` using `.in("match_id", myMatchIds)`.
- `src/pages/players/[id]/badges.astro:33-38`: Stage 1 queries `players`, `view_player_stats_all_time`, `view_player_stats_yearly`, `match_players`. Lines 66-72 execute Stage 2 (`match_players.in("match_id", ownMatchIds)`). Lines 77-79 execute Stage 3 sequential await for `players.select("nickname").eq("id", duoPartnerId)`.
- `src/pages/badges/search.astro:28-33, 39-44, 66-72`: Follows identical 3-stage sequential waterfall.
- `src/pages/admin/matches/create.astro:16-28`: Executes sequential `await players`, then `await fields`.
- `src/pages/admin/matches/edit/[id].astro:21-42`: Executes sequential `await match`, then `await fields`, then `await players`.
- `src/pages/index.astro:26, 55`: Executes `supabase.from("matches").select("id", { count: "exact", head: true })`, only using the error object (`hasConnectionError = !!matchesCountError`), ignoring the count.
- `src/pages/teams.astro:19-35`: Fetches all `match_players` to compute top loyal players per team via JavaScript maps and reduce loops.
- `src/pages/ranking.astro:51, 67-76`: Fetches all years from `view_player_stats_yearly` without SQL `DISTINCT`. If the default year has no records, lines 68-75 fire a second sequential query to `view_player_stats_yearly`.
- `supabase/migrations/20260822231446_create_stats_views_20260820.sql`: Contains view definitions (`view_player_streaks`, `view_head_to_head`, `view_field_dominance`). No `CREATE INDEX` statements exist for foreign keys `match_players(match_id)`, `match_players(player_id)`, `matches(field_id)`, or `matches(date DESC)`.
- `src/types/database.types.ts:163-181, 274-286`: Defines `view_totals_global`, `view_totals_yearly`, and `view_match_outcomes`. Grep search confirms zero queries against these three views across the entire codebase.

### SSR & Server-Side Efficiency
- `astro.config.mjs:20`: Configured with `output: "server"` and `@astrojs/vercel`.
- `src/pages/badges.astro:1-361`: Static content, 0 database queries. Does not declare `export const prerender = true`.
- `src/pages/404.astro:1-45` & `src/pages/500.astro:1-46`: Static error pages. Neither declares `export const prerender = true`.
- `src/pages/calendar.astro:105-132`: Maps over all years (`calendarYearsData`), rendering `<MatchCard match={match} />` inside hidden containers (`<div class="hidden" data-match-detail={match.id}>`) for every match in club history.
- `src/middleware.ts:12-18, 23-35`: `supabase.auth.getSession()` runs on every request. On `/admin`, both `getSession()` and `getUser()` are awaited.
- `src/pages/index.astro:2-5`, `src/pages/matches.astro:2-5`, `src/components/shared/Header.astro:5-6`: Public pages set `Cache-Control: public, s-maxage=300`, while `Header.astro` dynamically inspects `Astro.locals.session` to render admin profile/actions.
- `astro.config.mjs:27-30`: `prefetch: { prefetchAll: true, defaultStrategy: "hover" }` triggers prefetch fetch requests for SSR routes on any link hover.

### Asset Loading & Optimization
- `src/styles/global.css:1`: `@import '@fontsource-variable/sora';` imports variable font. `Main.astro:64-70` preloads `sora-latin-wght-normal.woff2`. No `@font-face` metric override fallback (`size-adjust`) is defined.
- `astro.config.mjs:19`: `icon()` integration with `@iconify-json/material-symbols`. Grep search identifies 250+ icon usages inlining full SVG markup directly into repeated cards and table rows without SVG sprites.

### Bundle & Dependencies
- `package.json:20, 22`: Declares `"@fontsource-variable/roboto-mono": "^5.2.8"` and `"@fontsource/poppins": "^5.2.7"`. Grep search in `src/` yields 0 imports.
- `src/pages/players/[id].astro:1124` & `src/components/features/gamification/ProgressionChart.astro:34`: Import `import { Chart } from "chart.js/auto"`.
- `dist/client/_astro/`: Build output reveals `chartTheme.CVn19bXp.js` weighs **202,899 bytes (203 kB)**.
- `src/components/features/ux/ShareButtons.astro:42`: Statically imports `import { toBlob } from "html-to-image"` in a client script tag, bundled as `15.2 kB`.
- `src/pages/teams-builder.astro:188-518`: Uses `<script is:inline define:vars={{ playersData }}>` containing 330+ lines of unbundled JS and an embedded JSON data object.

---

## 2. Findings Matrix

| ID | Category | Severity | File Path | Line Numbers | Title |
|---|---|---|---|---|---|
| `PERF-DB-01` | Database | **Crítica** | `src/pages/matches.astro` | `28-50, 64-85` | In-memory pagination and unpaginated historical fetch of matches with nested rosters |
| `PERF-DB-02` | Database | **Alta** | `src/pages/hall-of-fame.astro` | `88-103, 110-171` | Unindexed historical join & O(K²) client-side teammate combinations for duo stats |
| `PERF-DB-03` | Database | **Alta** | `src/pages/players/[id].astro` | `55-100, 123-130, 145-149` | Sequential query waterfall and full-table club scan to compute average win percentage |
| `PERF-DB-04` | Database | **Alta** | `src/pages/players/[id]/badges.astro`, `src/pages/badges/search.astro` | `33-38, 66-72, 77-79` | Three-stage sequential waterfall with oversized `.in()` UUID query parameters |
| `PERF-DB-05` | Database | **Media** | `src/pages/admin/matches/create.astro`, `src/pages/admin/matches/edit/[id].astro` | `16-28` (create), `21-42` (edit) | Unparallelized sequential awaits in admin form setup |
| `PERF-DB-06` | Database | **Media** | `src/pages/index.astro` | `21-26, 55` | Redundant exact match count query on homepage |
| `PERF-DB-07` | Database | **Media** | `src/pages/teams.astro` | `19-35` | Full `match_players` scan and in-memory aggregation for top loyal players |
| `PERF-DB-08` | Database | **Media** | `src/pages/ranking.astro` | `51, 67-76` | Speculative season query causing redundant sequential fallback query |
| `PERF-DB-09` | Database | **Alta** | `supabase/migrations/20260822231446_create_stats_views_20260820.sql` | Migration file / schema | Missing foreign key and ordering indexes on core PostgreSQL tables |
| `PERF-DB-10` | Database | **Baja** | `src/types/database.types.ts`, `AGENTS.md` | `163-181, 274-286` (types), `40` (AGENTS) | Dead database views (`view_totals_global`, `view_totals_yearly`, `view_match_outcomes`) |
| `PERF-SSR-01` | SSR | **Alta** | `src/pages/badges.astro`, `src/pages/404.astro`, `src/pages/500.astro` | `1-361` (badges), `1-45` (404) | Dynamic serverless function execution on static pages lacking `prerender` |
| `PERF-SSR-02` | SSR | **Alta** | `src/pages/calendar.astro` | `105-132` | Massive DOM bloat from rendering hidden `MatchCard` components for all historical matches |
| `PERF-SSR-03` | SSR | **Media** | `src/middleware.ts` | `12-18, 23-35` | Global auth session evaluation on public routes and duplicate auth checks on `/admin` |
| `PERF-SSR-04` | SSR | **Media** | `src/pages/index.astro`, `src/pages/matches.astro`, `src/components/shared/Header.astro` | `2-5` (pages), `5-6` (Header) | Public CDN caching (`s-maxage`) collision risk with session-aware Header navigation |
| `PERF-SSR-05` | SSR | **Baja** | `astro.config.mjs` | `27-30` | Overly aggressive hover prefetching triggering unnecessary serverless executions |
| `PERF-ASSET-01` | Assets | **Media** | `src/components/MatchCard.astro`, `src/pages/matches.astro` | Repeated components | Raw inline SVG duplication across list items increasing HTML document size |
| `PERF-ASSET-02` | Assets | **Baja** | `src/styles/global.css`, `src/layouts/Main.astro` | `1-13` (CSS), `64-70` (Main) | Font fallback metric mismatch causing potential Cumulative Layout Shift (CLS) |
| `PERF-BUNDLE-01` | Bundle | **Alta** | `src/pages/players/[id].astro`, `src/components/features/gamification/ProgressionChart.astro` | `1124` (player), `34` (chart) | Monolithic `chart.js/auto` import bundling 203 kB of unused charts in client bundle |
| `PERF-BUNDLE-02` | Bundle | **Media** | `src/components/features/ux/ShareButtons.astro` | `42` | Eager static import of `html-to-image` on initial page load |
| `PERF-BUNDLE-03` | Bundle | **Media** | `src/pages/teams-builder.astro` | `188-518` | 330+ line unminified inline script with serialized dataset in page HTML |
| `PERF-BUNDLE-04` | Bundle | **Baja** | `package.json` | `20, 22` | Unused font packages (`roboto-mono`, `poppins`) declared as production dependencies |

---

## 3. Logic Chain

1. **Database Delegation & PostgREST Limits:**
   - In `matches.astro` (Obs: `28-50`), downloading all matches with nested rosters to paginate in memory means payload size increases $O(N)$ with match history. Furthermore, Supabase PostgREST imposes a default maximum limit of 1000 rows. When `match_players` exceeds 1000 records, joins silently truncate, corrupting roster displays. Pushing `range()` and `eq()` to SQL eliminates the payload overhead and guarantees correctness.
2. **Sequential Query Waterfalls:**
   - In `players/[id].astro` (Obs: `55-100, 123-130`), the server waits for `allPlayerMatches` to complete before extracting `myMatchIds` and launching the query for `teammateRows`. Because network roundtrips between Vercel Serverless and Supabase typically take 30–80ms each, sequential stages add 100–240ms of pure idle latency to TTFB.
   - In `hall-of-fame.astro` (Obs: `15-20, 88-103`), awaiting `players` first and then launching `Promise.all` adds an avoidable sequential hop.
3. **Database Computation vs Node.js Computation:**
   - In `players/[id].astro` (Obs: `73, 145-149`), fetching every single player's `win_pct` from `view_player_stats_all_time` just to execute `reduce()` in JS transfers unnecessary rows over the wire. A single SQL `SELECT avg(win_pct)` or moving it into a summary view reduces network payload from $N$ rows to 1 scalar value.
   - In `hall-of-fame.astro` (Obs: `110-171`), the nested $O(K^2)$ teammate permutation algorithm executed on historical rosters consumes CPU on the serverless instance on every request. Calculating duo statistics in Postgres leverages database parallelism and indexing.
4. **Static Prerendering vs Serverless Invocations:**
   - In `badges.astro` (Obs: `1-361`), the entire badge hierarchy and tier definitions are hardcoded static data. Rendering this page via SSR incurs cold-start latency (200–800ms) and consumption of Vercel serverless compute limits. Setting `export const prerender = true` generates static HTML at build time, serving it from Vercel's global CDN edge in <20ms.
5. **Client Bundle Tree-Shaking:**
   - Building the project (Obs: build task output) revealed `dist/client/_astro/chartTheme.CVn19bXp.js` at **202.9 kB**. Tracing imports (Obs: `[id].astro:1124`, `ProgressionChart.astro:34`) confirmed `import { Chart } from "chart.js/auto"`. Tree-shaking Chart.js to import only `LineController`, `LineElement`, `PointElement`, `LinearScale`, `CategoryScale`, and `Tooltip` reduces the Chart.js footprint to ~40–50 kB.
   - Replacing static `import { toBlob } from "html-to-image"` (Obs: `ShareButtons.astro:42`) with dynamic `await import("html-to-image")` defers 15 kB of JS until user interaction.

---

## 4. Deep-Dive: Priority Findings & Technical Remediation

### `PERF-DB-01`: In-memory pagination and unpaginated historical fetch in `matches.astro`
- **Location:** `src/pages/matches.astro:28-50, 64-85`
- **Impact:** Downloads the complete match history (and all associated player rosters) over HTTP on every page view, including page 1. With 100 matches and 10 players each, this pulls >1000 records, exceeding default PostgREST limit and increasing TTFB and memory usage.
- **Recommended Implementation:**
  ```ts
  // Push filters and pagination to Supabase query
  let query = supabase
    .from("matches")
    .select(`
      id, date, result, video_url, field_id,
      fields (name),
      match_players (team, players (nickname))
    `, { count: "exact" })
    .order("date", { ascending: false });

  if (filters.year) {
    query = query.gte("date", `${filters.year}-01-01`).lte("date", `${filters.year}-12-31`);
  }
  if (filters.from) query = query.gte("date", filters.from);
  if (filters.to) query = query.lte("date", filters.to);
  if (filters.field_id) query = query.eq("field_id", filters.field_id);
  if (filters.result) query = query.eq("result", filters.result);

  const start = (currentPage - 1) * MATCHES_PER_PAGE;
  query = query.range(start, start + MATCHES_PER_PAGE - 1);
  const { data: matches, count: totalMatches, error } = await query;
  ```

### `PERF-DB-02`: Historical match-player join & JS teammate permutations in `hall-of-fame.astro`
- **Location:** `src/pages/hall-of-fame.astro:88-103, 110-171`
- **Impact:** Transfers the entire `match_players` table with joins over the wire to run a JavaScript nested combinatorics loop calculating duo win rates on every request.
- **Recommended Implementation:**
  - Create a PostgreSQL view or function `view_top_duos` that aggregates pairs directly in Postgres:
  ```sql
  create or replace view view_top_duos as
  with pairs as (
    select
      a.player_id as p1_id,
      b.player_id as p2_id,
      m.id as match_id,
      (m.result = a.team and m.result <> 'draw') as win
    from match_players a
    join match_players b on b.match_id = a.match_id and a.player_id < b.player_id and a.team = b.team
    join matches m on m.id = a.match_id
  )
  select
    p1_id, p2_id,
    count(*) as matches,
    count(*) filter (where win) as wins,
    round(100.0 * count(*) filter (where win) / count(*)) as win_rate
  from pairs
  group by p1_id, p2_id
  having count(*) >= 3
  order by win_rate desc, matches desc;
  ```
  - In `hall-of-fame.astro`, query `view_top_duos` directly with `limit(5)`.

### `PERF-DB-03`: Sequential waterfall and whole-club scan in `players/[id].astro`
- **Location:** `src/pages/players/[id].astro:55-100, 123-130, 145-149`
- **Impact:** 2-stage network waterfall (7 queries, then 1 query). Downloads all players' `win_pct` to compute one club average in JS.
- **Recommended Implementation:**
  - Parallelize queries or consolidate into a single RPC `get_player_profile(p_player_id)`.
  - Replace `allStats.reduce(...)` with a lightweight scalar query or static constant:
  ```ts
  // Instead of select("win_pct") across all players:
  // Compute directly or fetch single row from an aggregated view:
  const { data: avgRow } = await supabase.rpc("get_club_avg_win_pct");
  ```
  - Eliminate the `teammateRows` waterfall by fetching partner/nemesis via `view_head_to_head` filtered by `player_a_id = id`.

### `PERF-SSR-01`: Dynamic serverless execution on static pages
- **Location:** `src/pages/badges.astro:1-361`, `src/pages/404.astro:1-45`, `src/pages/500.astro:1-46`
- **Impact:** Spawns Vercel Serverless Functions and runs SSR middleware on every request for purely static HTML content.
- **Recommended Implementation:**
  - Add `export const prerender = true;` to `badges.astro` and `404.astro`.
  - Allows Vercel to serve them as static edge assets without compute cost or cold-start latency.

### `PERF-SSR-02`: Massive DOM bloating in `calendar.astro`
- **Location:** `src/pages/calendar.astro:105-132`
- **Impact:** For every match in club history (across all past years), it pre-renders full `MatchCard` components inside `<div class="hidden">`. This inflates the initial HTML payload by tens of kilobytes and wastes client DOM parsing time.
- **Recommended Implementation:**
  - Render match details only for the currently active year, or fetch match details on demand via a lightweight endpoint (`/api/matches?date=...` or `/api/matches/[id]`).

### `PERF-BUNDLE-01`: Monolithic Chart.js bundle (203 kB)
- **Location:** `src/pages/players/[id].astro:1124`, `src/components/features/gamification/ProgressionChart.astro:34`
- **Impact:** Bundles the full `chart.js/auto` library into the client bundle, generating a 203 kB chunk containing unused chart controllers and elements.
- **Recommended Implementation:**
  - Change import to modular Chart.js:
  ```ts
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

### `PERF-BUNDLE-02`: Eager loading of `html-to-image`
- **Location:** `src/components/features/ux/ShareButtons.astro:42`
- **Impact:** `html-to-image` (15.2 kB) is bundled and evaluated on page load on every page featuring share buttons, even if the user never clicks the button.
- **Recommended Implementation:**
  - Convert `import { toBlob } from "html-to-image";` to a dynamic import inside the click event listener:
  ```ts
  btn?.addEventListener("click", async () => {
    // ...
    const { toBlob } = await import("html-to-image");
    const raw = await toBlob(target, { ... });
    // ...
  });
  ```

---

## 5. Caveats

- **Supabase Remote Environment Access:** The audit was conducted through static code analysis, SQL migration inspection, and local build verification (`npm run build`). Live query execution plans (`EXPLAIN ANALYZE`) on the production Supabase database were not run because interactive MCP database queries require direct connection credentials.
- **Data Volume Scale:** In the current small dataset, in-memory filtering in `matches.astro` and `teams.astro` may not visibly degrade response times, but will abruptly degrade and break (due to PostgREST 1000-row limit) as the club records more seasons.
- **View Transitions Compatibility:** Switching `html-to-image` to dynamic import must preserve Safari clipboard gesture handling (promise passed to `ClipboardItem`).

---

## 6. Conclusion

SGSC has a clean architectural foundation and strictly adheres to explicit column selection across all queries. However, performance is throttled by:
1. Pushing SQL responsibilities (filtering, sorting, pagination, combinatorics) into serverless Node.js memory.
2. Unnecessary serverless SSR for static pages (`badges.astro`).
3. Bloated client bundles caused by non-tree-shaken dependencies (`chart.js/auto`, eager `html-to-image`).
4. Multi-hop sequential query waterfalls on high-traffic profile and badge pages.

Addressing these bottlenecks through database pushdown, static prerendering, modular dependency imports, and SQL indexing will significantly improve TTFB, reduce serverless execution costs, and ensure smooth horizontal scalability.

---

## 7. Verification Method

To independently verify all findings and test proposals:

1. **Verify No Wildcard Selects (`select(*)`):**
   ```powershell
   # Confirm zero occurrences of select(*) in pages
   rg '\.select\(["'']\*' src/pages
   ```
2. **Verify Client Bundle Size:**
   ```powershell
   npm run build
   # Inspect generated client JS files in dist/client/_astro/
   Get-ChildItem dist/client/_astro/*.js | Select-Object Name, Length
   ```
   *Expected Observation:* `chartTheme.*.js` exceeds 200,000 bytes due to `chart.js/auto`.
3. **Verify Prerender Status:**
   ```powershell
   # Check which pages are prerendered
   rg 'prerender' src/pages
   ```
   *Expected Observation:* Only `compare.astro` declares prerender (`false`); `badges.astro` and `404.astro` lack prerender declarations.
4. **Run Project Test Suite:**
   ```powershell
   npm run test:run
   ```
   *Expected Result:* All 34 test files (201 tests) pass without regression.
