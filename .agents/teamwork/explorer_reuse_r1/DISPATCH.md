# Dispatch: Code Reuse & Deduplication Explorer (R2)

## 2026-09-25T22:44:00Z

## Mission
Conduct a thorough, read-only code duplication and component reuse audit of the SGSC project (Requirement R2 from ORIGINAL_REQUEST.md).

## Boundaries & Constraints
- STRICTLY READ-ONLY: Do not modify any source code files.
- Working directory: `e:\Dev\proyectos\sgsc\.agents\teamwork\explorer_reuse_r1\`
- Output report: `e:\Dev\proyectos\sgsc\.agents\teamwork\explorer_reuse_r1\handoff.md`
- Original request reference: `e:\Dev\proyectos\sgsc\.agents\teamwork\ORIGINAL_REQUEST.md`
- Every finding MUST cite verified relative file paths and line numbers.

## Focus Areas
1. **Astro Components Structure**:
   - Inspect `src/components/` (`global/`, `ui/`, `sections/`, `features/`) and `src/layouts/`.
   - Identify UI elements that are duplicated or reinvented across different components instead of reusing existing atomic components.
2. **Page Logic & Data Fetching Duplication**:
   - Inspect `src/pages/` (both public and `/admin/`).
   - Identify repetitive frontmatter scripts, redundant Supabase query patterns, repetitive parameter parsing or error handling.
3. **TypeScript Utilities & Helpers**:
   - Inspect `src/lib/`, `src/utils/`, or inline helper functions across components and pages.
   - Look for date formatting, stat calculations, string formatting, team splitting logic duplicated across multiple files.
4. **Form Handling & Validation Logic**:
   - Review how admin forms (players, matches, fields) handle submissions, validations, error states, and feedback. Look for opportunities to extract reusable form primitives.
5. **Architectural & Component Organization**:
   - Compare component locations against AGENTS.md conventions (`global/`, `ui/`, `sections/`, `features/<name>/`).

## Deliverable
Write a comprehensive report to `e:\Dev\proyectos\sgsc\.agents\teamwork\explorer_reuse_r1\handoff.md` with:
- Summary of code reuse health and duplication hot-spots
- Detailed findings table (ID, Category, Severity [Crítica, Alta, Media, Baja], Files Affected, Line Numbers, Title)
- Deep-dive for each finding: Exact locations in affected files, Analysis of duplicated logic/UI, Proposed refactoring/unification architecture (specifying exact abstraction or component).
