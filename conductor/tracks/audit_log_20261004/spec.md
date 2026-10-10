# Specification: Registro de Cambios y Auditoría con Timeline DaisyUI

## 1. Overview
Implementación de un sistema de registro de cambios y auditoría (changelog) en el panel de administración (`/admin`). Captura de forma automática e inmutable todas las operaciones de mutación (`INSERT`, `UPDATE`, `DELETE`) en las entidades `players`, `matches`, `match_players` y `fields`, almacenando autor (`auth.uid()`), timestamp y diffs exactos (`old_data` vs `new_data`). Visualización cronológica en página dedicada `/admin/audit` con el componente `timeline` de DaisyUI, más un widget de últimos eventos en el dashboard `/admin`.

---

## 2. Architectural & Data Design (Supabase / PostgreSQL)

### 2.1 Tabla `audit_logs`
- `id`: `uuid` PRIMARY KEY DEFAULT `gen_random_uuid()`
- `created_at`: `timestamptz` NOT NULL DEFAULT `now()`
- `user_id`: `uuid` REFERENCES `auth.users(id)` ON DELETE SET NULL
- `table_name`: `text` NOT NULL (`'players'`, `'matches'`, `'match_players'`, `'fields'`)
- `record_id`: `text` NOT NULL
- `parent_entity_type`: `text` NULL (ej. `'matches'` para `match_players`)
- `parent_entity_id`: `text` NULL (ej. `match_id` para relacionar jugadores convocados al partido)
- `action`: `text` NOT NULL CHECK (`action` IN ('INSERT', 'UPDATE', 'DELETE'))
- `old_data`: `jsonb` NULL (nulo en `INSERT`)
- `new_data`: `jsonb` NULL (nulo en `DELETE`)
- `changed_fields`: `text[]` NULL (lista de columnas modificadas en `UPDATE`)

### 2.2 Índices
- `idx_audit_logs_created_at`: sobre `created_at DESC`
- `idx_audit_logs_table_name`: sobre `table_name`
- `idx_audit_logs_action`: sobre `action`
- `idx_audit_logs_record_id`: sobre `record_id`

### 2.3 Triggers y Funciones
- Función trigger `process_audit_log()` con `SECURITY DEFINER` que:
  - Extrae `auth.uid()` del contexto de sesión.
  - Para `UPDATE`: calcula claves distintas entre `to_jsonb(OLD)` y `to_jsonb(NEW)`, almacenando solo campos que cambiaron en `changed_fields`.
  - Para `match_players`: asocia `parent_entity_type = 'matches'` y `parent_entity_id = NEW.match_id` (o `OLD.match_id`).
- Triggers `AFTER INSERT OR UPDATE OR DELETE` en `public.players`, `public.matches`, `public.match_players` y `public.fields`.

### 2.4 Seguridad (RLS)
- Habilitar RLS en `public.audit_logs`.
- Política `SELECT`: permitida exclusivamente a usuarios autenticados con rol `admin` (`auth.jwt()->'app_metadata'->>'role' = 'admin'`).
- Políticas `INSERT`, `UPDATE`, `DELETE`: denegadas para clientes REST/GraphQL (inserción únicamente vía triggers `SECURITY DEFINER`, tabla inmutable).

---

## 3. Functional Requirements

### 3.1 Página Dedicada `/admin/audit`
- **Filtros por servidor (SSR):**
  - Entidad/Sección: Todas, Jugadores (`players`), Partidos (`matches`), Sedes (`fields`).
  - Acción: Todas, Creación (`INSERT`), Edición (`UPDATE`), Eliminación (`DELETE`).
  - Rango de fechas: Desde / Hasta.
- **Paginación SSR:**
  - 20 registros por página con selector de página y total de eventos.
- **Componente Timeline (DaisyUI):**
  - Layout: `timeline timeline-vertical timeline-compact`.
  - `timeline-start`: fecha y hora formateada (`DD/MM/YYYY HH:mm`) con tipografía `text-xs opacity-70 font-mono`.
  - `timeline-middle`: icono semántico (`material-symbols`) con badges de estado (`badge-success` para inserción, `badge-warning` para edición, `badge-error` para eliminación).
  - `timeline-end`: tarjeta visual con:
    - Identificador y nombre legible de la entidad afectada.
    - Usuario responsable (email o identificador admin).
    - Lista visual de atributos modificados: `campo`: `valor anterior` -> `valor nuevo` con estilizado diferenciado.
    - Acordeón (`collapse collapse-arrow`) para visualizar el payload JSON íntegro en caso de requerir auditoría profunda.
- **Compatibilidad ClientRouter:**
  - Navegación e interacción reactiva bajo `astro:page-load` sin perder listeners de filtros.

### 3.2 Widget en Dashboard `/admin/index.astro`
- Card de "Últimos cambios del sistema" que consulta los 5 registros más recientes de `audit_logs`.
- Mini-timeline o lista estilizada con fecha relativa, entidad y tipo de acción.
- Botón / enlace "Ver registro completo" dirigido a `/admin/audit`.

### 3.3 Tipado y Modelado TypeScript
- Generación de tipos actualizados en `src/types/database.types.ts` mediante Supabase MCP.
- Interfaces auxiliares de presentación en `src/types/audit.ts` para tipar diffs y metadatos de auditoría.

---

## 4. Non-Functional Requirements
- **Inmutabilidad:** Ningún usuario ni administrador puede alterar o purgar registros de `audit_logs` desde la aplicación.
- **Rendimiento:** Consultas de historial con paginación indexada por timestamp sin sobrecargar la base de datos.
- **Accesibilidad y Diseño:** Consistencia total con Sora Variable, DaisyUI 5 y compatibilidad con temas claro y oscuro (`theme-change`).

---

## 5. Acceptance Criteria
- [ ] Migración aplicada en Supabase creando `audit_logs`, triggers y políticas RLS inmutables.
- [ ] Alta, modificación y cambio de estado de jugadores (`players`) genera automáticamente un registro en `audit_logs`.
- [ ] Creación y edición de partidos (`matches`) y planteles (`match_players`) genera registros asociados correctamente al partido.
- [ ] Modificación de sedes (`fields`) genera registros de auditoría.
- [ ] La página `/admin/audit` renderiza el timeline de DaisyUI mostrando autor, fecha, entidad y comparativa de campos modificados.
- [ ] El widget resumen en `/admin/index.astro` muestra los 5 eventos más recientes y enlaza a la vista completa.
- [ ] Tests unitarios implementados cubriendo formateo de diffs, helpers de auditoría y validación de tipos.
- [ ] Tests E2E con Playwright validando navegación, filtros y visualización de cambios.

---

## 6. Out of Scope
- Revertir automáticamente cambios desde la interfaz de auditoría (undo/rollback en un clic).
- Auditoría de inicios de sesión o eventos de autenticación en Supabase Auth.
