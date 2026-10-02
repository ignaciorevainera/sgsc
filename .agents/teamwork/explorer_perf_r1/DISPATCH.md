# Dispatch: Performance & Optimization Explorer (R3)

## 2026-09-25T22:44:00Z

## Mission
Conduct a thorough, read-only performance and optimization audit of the SGSC project (Requirement R3 from ORIGINAL_REQUEST.md).

## Boundaries & Constraints
- STRICTLY READ-ONLY: Do not modify any source code files.
- Working directory: `e:\Dev\proyectos\sgsc\.agents\teamwork\explorer_perf_r1\`
- Output report: `e:\Dev\proyectos\sgsc\.agents\teamwork\explorer_perf_r1\handoff.md`
- Original request reference: `e:\Dev\proyectos\sgsc\.agents\teamwork\ORIGINAL_REQUEST.md`
- Every finding MUST cite verified relative file paths and line numbers.

## Focus Areas
1. **Database Queries & Data Fetching**:
   - Check all database queries across pages (`src/pages/**/*.astro`) and API endpoints.
   - Verify compliance with the AGENTS.md rule: "never `select(*)` in pages — always explicit columns". Check if any file violates this.
   - Check for N+1 query patterns, sequential queries that could be parallelized via `Promise.all`, or excessive data fetching.
   - Analyze database views and queries (`view_player_stats_all_time`, `view_player_stats_yearly`, `view_match_outcomes`, `view_totals_global`, `view_totals_yearly`) and check if missing indexes or costly joins could hurt performance.
2. **SSR & Server-side Efficiency**:
   - Inspect Astro server configuration (`astro.config.mjs`), `@astrojs/vercel` adapter settings, caching headers (Cache-Control), and response streaming.
   - Evaluate frontmatter execution bottlenecks in heavy SSR pages (e.g. stats, leaderboard, match history).
3. **Asset Loading & Optimization**:
   - Fonts: Check `@fontsource-variable/sora` loading, font-display strategy, layout shift risks.
   - Icons: Review `astro-icon` and `material-symbols` usage and bundle impact.
   - Images and static assets: review optimization, sizing, responsive images.
4. **Bundle & Dependency Impact**:
   - Review `package.json` dependencies and devDependencies for heavy or unnecessary libraries.
   - Check client-side JavaScript shipped to browser (`client:load`, `client:idle`, vanilla `<script>` tags). Are scripts tree-shaken and minimal?

## Deliverable
Write a comprehensive report to `e:\Dev\proyectos\sgsc\.agents\teamwork\explorer_perf_r1\handoff.md` with:
- Summary of performance profile and bottleneck analysis
- Detailed findings table (ID, Category, Severity [Crítica, Alta, Media, Baja], File Path, Line Numbers, Title)
- Deep-dive for each finding: Verified locations, Detailed impact analysis, Recommended technical optimization.
