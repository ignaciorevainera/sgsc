# Specification: ABM de Canchas (Fields) para Administradores

## Overview
Proveer un módulo completo de administración (CRUD / ABM) para las canchas o sedes deportivas (`fields`) en SGSC. Esto permitirá a los administradores registrar nuevas canchas, editar datos existentes (nombre, localidad, dirección, superficie, contacto, ubicación en mapas), listar las canchas registradas con métricas de uso, y eliminarlas de forma segura siempre que no posean partidos históricos asociados.

## Schema Changes & Data Model
- **Tabla `fields` (PostgreSQL)**:
  - `id`: UUID (PK, default `gen_random_uuid()`)
  - `name`: TEXT NOT NULL (nombre del predio o cancha)
  - `city`: TEXT NOT NULL (ciudad o localidad)
  - `address`: TEXT NULL (dirección o calle y número)
  - `surface`: TEXT NULL (valores válidos: `sintetico`, `cesped_natural`, `parquet`, `cemento`, `otro`)
  - `phone`: TEXT NULL (teléfono o WhatsApp de contacto)
  - `google_maps_url`: TEXT NULL (enlace directo a Google Maps)
  - `created_at`: TIMESTAMPTZ DEFAULT now()
- **Migración Supabase**:
  - Script SQL para agregar las nuevas columnas a la tabla `fields` (`address`, `surface`, `phone`, `google_maps_url`).
  - Actualización de tipos TypeScript en `src/types/database.types.ts`.

## Functional Requirements
1. **Listado de Canchas (`/admin/fields`)**:
   - Visualización tabular/card responsive de todas las canchas registradas.
   - Columnas/datos visibles: Nombre, Localidad (`city`), Dirección (`address`), Superficie (badge DaisyUI), Contacto (enlace tel/wa si existe), Enlace Maps (icono con tooltip/enlace externo), Contador de partidos disputados en dicha sede.
   - Acciones por fila: Botón "Editar" (redirige a `/admin/fields/edit/[id]`) y Botón "Eliminar" (con diálogo/modal de confirmación).
   - Botón destacado "Nueva Cancha" hacia `/admin/fields/create`.
   - Empty state amigable cuando no haya canchas registradas.
   - Estado de error y reintento (`ErrorRetry`).

2. **Creación de Cancha (`/admin/fields/create`)**:
   - Formulario SSR con validación en servidor (`src/lib/utils/fieldForm.ts`).
   - Campos obligatorios: `name`, `city`.
   - Campos opcionales: `address`, `surface` (dropdown DaisyUI: Sintético, Césped Natural, Parquet, Cemento, Otro), `phone`, `google_maps_url`.
   - Validación de formato URL si se ingresa `google_maps_url`.
   - En éxito: redirección a `/admin/fields?toast=success&msg=Cancha+creada+correctamente`.
   - En error: mensaje de error claro en toast y mensajes por campo.

3. **Edición de Cancha (`/admin/fields/edit/[id]`)**:
   - Carga inicial SSR de los datos de la cancha seleccionada. Si no existe, manejo 404.
   - Mismo formulario reutilizable (`FieldFormFields.astro`).
   - En éxito: redirección a `/admin/fields?toast=success&msg=Cancha+actualizada+correctamente`.

4. **Eliminación Segura de Cancha (`/admin/fields/delete/[id]` o acción POST)**:
   - Validación de integridad referencial: consulta si la cancha tiene registros asociados en `matches` (`field_id = id`).
   - Si tiene partidos vinculados: operación bloqueada con mensaje de advertencia ("No se puede eliminar la cancha porque tiene N partidos asociados").
   - Si no tiene partidos: eliminación confirmada y feedback de éxito.

5. **Navegación e Integración en Panel de Administración (`/admin`)**:
   - Agregar sección/card "Gestión de Canchas" en `/admin/index.astro` junto a Partidos y Plantel, con accesos a "Nueva Cancha" y "Gestionar Canchas".
   - Conteo de canchas registradas en el dashboard si corresponde.

6. **Auditoría**:
   - Las mutaciones (INSERT, UPDATE, DELETE) en `fields` quedan registradas para trazabilidad administrativa en `audit_logs` mediante la infraestructura existente.

## Non-Functional Requirements
- **SSR & Arquitectura**: Uso de `Astro.locals.supabase` en páginas del admin (protegidas por middleware de sesión).
- **Consultas Explícitas**: Cumplir con la regla del proyecto: nunca usar `select('*')`, listar columnas explícitas.
- **UI & Accesibilidad**: Tailwind CSS 4 + DaisyUI 5, tokens semánticos, sin colores hardcodeados, soporte de tema claro/oscuro y responsive en móvil (touch target mínimo 44x44px).
- **Tipado estricto**: Tipos de TypeScript consistentes con el schema de base de datos.
- **TDD / Testing**: Tests unitarios para validaciones y utilidades (`tests/unit/lib/utils/fieldForm.test.ts`).

## Acceptance Criteria
- [ ] La tabla `fields` cuenta con las columnas `address`, `surface`, `phone`, `google_maps_url` y tipos sincronizados.
- [ ] El administrador puede ver el listado de canchas con sus datos, superficie y partidos jugados.
- [ ] El administrador puede dar de alta una nueva cancha con validación de obligatoriedad en `name` y `city`.
- [ ] El administrador puede editar cualquier cancha existente.
- [ ] Se previene la eliminación de canchas que tienen partidos disputados, notificando al usuario.
- [ ] Se permite la eliminación de canchas huérfanas sin partidos asociados.
- [ ] La página principal `/admin` enlaza de forma clara al nuevo módulo de canchas.
- [ ] Todo el flujo funciona correctamente en móviles y navegadores de escritorio.

## Out of Scope
- Soft-delete (se utiliza bloqueo estricto por integridad referencial).
- Asignación de canchas en tiempo real desde la carga de partidos (el partido seleccionará de las canchas ya existentes).
