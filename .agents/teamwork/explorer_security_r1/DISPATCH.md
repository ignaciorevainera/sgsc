# Dispatch: Security & Access Control Explorer (R1)

## 2026-09-25T22:44:00Z

## Mission
Conduct a thorough, read-only security audit of the SGSC project (Requirement R1 from ORIGINAL_REQUEST.md).

## Boundaries & Constraints
- STRICTLY READ-ONLY: Do not modify any source code files.
- Working directory: `e:\Dev\proyectos\sgsc\.agents\teamwork\explorer_security_r1\`
- Output report: `e:\Dev\proyectos\sgsc\.agents\teamwork\explorer_security_r1\handoff.md`
- Original request reference: `e:\Dev\proyectos\sgsc\.agents\teamwork\ORIGINAL_REQUEST.md`
- Every finding MUST cite verified relative file paths and line numbers.

## Focus Areas
1. **Supabase SSR & Client Configuration**:
   - Inspect `src/lib/supabase.ts`, `@supabase/ssr` usage, cookie handling, session management, token refresh.
   - Review client separation (`supabase` direct vs `createAstroSupabase(context)` SSR).
2. **Environment Variables**:
   - Check how `SUPABASE_URL`, `SUPABASE_KEY`, service role keys, and other secrets are loaded, exposed, or validated.
   - Check if any secret is exposed to the client or in client-side bundles.
3. **Protected Routes & Middleware**:
   - Inspect `src/middleware.ts` and how `/admin/*` is protected.
   - Verify redirection logic, authentication checks, edge cases, bypass possibilities.
4. **CSRF & API Security**:
   - Review CSRF checks on POST endpoints (`/admin`, `/api/auth/signout`, etc.).
   - Verify origin/referer validation and content-type handling.
5. **Postgres RLS Policies & Database Functions**:
   - Inspect migrations in `supabase/migrations/` (or wherever SQL files are located) and `src/types/database.types.ts`.
   - Check RLS policies for `players`, `matches`, `match_players`, `fields`.
   - Check permissions on RPC functions like `create_complete_match`.
6. **Error Handling & Information Leaks**:
   - Check if stack traces, internal errors, or sensitive database schema details leak to the client.

## Deliverable
Write a comprehensive report to `e:\Dev\proyectos\sgsc\.agents\teamwork\explorer_security_r1\handoff.md` with:
- Summary of security posture
- Detailed findings table (ID, Category, Severity [Crítica, Alta, Media, Baja], File Path, Line Numbers, Title)
- Deep-dive for each finding: Verified location (file & lines), Risk/Threat model, Recommended technical remediation with code snippets.
