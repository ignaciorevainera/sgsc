# Implementation Plan: Registro de Cambios y Auditoría con Timeline DaisyUI

## Phase 1: Database Migration & Schema Setup (Supabase MCP)
- [x] Task: Database Migration Script Creation
  - [x] Crear archivo de migración SQL en `supabase/migrations/20261004_create_audit_logs.sql` con esquema de `audit_logs`, índices y RLS inmutable para administradores.
  - [x] Implementar función trigger `process_audit_log()` con cálculo automático de `changed_fields` y vinculación de entidad padre para `match_players`.
  - [x] Asignar triggers `AFTER INSERT OR UPDATE OR DELETE` sobre las tablas `players`, `matches`, `match_players` y `fields`.
- [x] Task: Apply Migration & Update TypeScript Types via Supabase MCP
  - [x] Aplicar la migración en Supabase utilizando herramientas del MCP (`apply_migration` / `execute_sql`).
  - [x] Regenerar tipos TypeScript actualizados en `src/types/database.types.ts` vía Supabase MCP.
- [x] Task: Phase Verification & Checkpoint (Refer to workflow.md)

## Phase 2: Types, Utilities & TDD Helpers for Audit Diffs
- [x] Task: Unit Tests for Audit Diffs & Formatting (Red Phase)
  - [x] Crear `tests/unit/lib/auditDiff.test.ts`.
  - [x] Escribir tests unitarios que verifiquen el parseo de `old_data` vs `new_data`, generación de diffs legibles, formateo de etiquetas en español y colores/badges semánticos.
  - [x] Ejecutar tests y comprobar estado fallido (Red).
- [x] Task: Implement Audit Diff Utilities (Green Phase)
  - [x] Crear `src/types/audit.ts` con definiciones de interfaz para registros y diffs.
  - [x] Implementar `src/lib/utils/auditDiff.ts` con helpers de normalización y comparación.
  - [x] Ejecutar tests unitarios con `npm run test:run` y verificar estado exitoso (Green).
- [x] Task: Phase Verification & Checkpoint (Refer to workflow.md)

## Phase 3: UI Components for Audit Timeline & Dashboard Widget
- [x] Task: Unit Tests for Audit UI Helpers
  - [x] Añadir tests unitarios para validación de props y helpers de renderizado de timeline.
- [x] Task: Implement DaisyUI Audit Timeline Components
  - [x] Crear `src/components/admin/audit/AuditTimelineItem.astro` utilizando la estructura `timeline` de DaisyUI (`timeline-start`, `timeline-middle`, `timeline-end`), badges y acordeón `collapse`.
  - [x] Crear `src/components/admin/audit/AuditTimeline.astro` integrando lista completa y estado vacío (`EmptyState.astro`).
- [x] Task: Implement Audit Summary Widget for Dashboard
  - [x] Crear `src/components/admin/audit/AuditRecentWidget.astro` con vista compacta de los últimos 5 eventos.
  - [x] Integrar el widget en `src/pages/admin/index.astro`.
- [x] Task: Phase Verification & Checkpoint (Refer to workflow.md)

## Phase 4: Dedicated Audit Page `/admin/audit`, E2E Tests & Integration
- [x] Task: Implement `/admin/audit.astro` Page
  - [x] Implementar carga SSR con consultas paginadas y filtros por entidad (`table_name`), acción (`action`) y rango de fechas.
  - [x] Integrar barra de filtros y controles de paginación asegurando compatibilidad con ClientRouter (`astro:page-load`).
  - [x] Agregar enlace de navegación hacia Auditoría en la cabecera / menú del panel de administración.
- [x] Task: Playwright E2E Tests for Audit Flow
  - [x] Crear `tests/e2e/admin-audit.spec.ts` cubriendo navegación hacia `/admin/audit`, timeline DaisyUI, filtros y acordeón de diffs.
  - [x] Validar presencia e interactividad del widget de últimos cambios en `/admin`.
- [x] Task: End-to-End & Integration Verification
  - [x] Realizar prueba funcional completa generando una mutación (jugador/partido) y validando la aparición inmediata del diff en `/admin/audit` y widget.
  - [x] Ejecutar suite de pruebas completa (`npm run test:run`, tests E2E y build de producción `npm run build`).
- [x] Task: Phase Verification & Checkpoint (Refer to workflow.md)
