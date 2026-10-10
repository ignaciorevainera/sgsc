# Implementation Plan: ABM de Canchas (Fields) para Administradores

## Phase 1: Database Migration & Type Synchronization
- [x] Task: Preparar migración SQL para extender la tabla `fields`
  - [x] Crear migración SQL agregando `address`, `surface`, `phone` y `google_maps_url` a la tabla `fields`
  - [x] Aplicar migración en el entorno de Supabase
- [x] Task: Sincronizar definiciones TypeScript
  - [x] Actualizar tipos de `fields` en `src/types/database.types.ts`
  - [x] Verificar que no haya errores de tipos en el proyecto (`npm run build`)
- [x] Task: Phase Verification & Checkpoint (Refer to workflow.md)

## Phase 2: Form Utilities & Server Validation (TDD)
- [x] Task: Escribir tests unitarios para utilidades de formulario de canchas
  - [x] Crear `tests/unit/lib/utils/fieldForm.test.ts`
  - [x] Definir casos de prueba para campos obligatorios (`name`, `city`), campos opcionales (`address`, `phone`), validación de `surface` y formato de `google_maps_url`
  - [x] Ejecutar tests y confirmar estado RED (falla esperada)
- [x] Task: Implementar lógica de validación y extracción
  - [x] Crear `src/lib/utils/fieldForm.ts` con `extractFieldFormValues` y `validateFieldForm`
  - [x] Ejecutar tests y confirmar estado GREEN
- [x] Task: Tests y lógica para verificación de integridad referencial antes de eliminación
  - [x] Crear tests para función helper de verificación de eliminación de canchas (verificar si tiene partidos asociados)
  - [x] Implementar helper de verificación en `src/lib/utils/fieldDeletion.ts`
- [x] Task: Phase Verification & Checkpoint (Refer to workflow.md)

## Phase 3: Componentes UI y Navegación del Panel de Administración
- [x] Task: Crear componente de campos de formulario `FieldFormFields.astro`
  - [x] Construir inputs para `name`, `city`, `address`, `phone`, `google_maps_url` y select para `surface` con DaisyUI
  - [x] Incorporar feedback visual de errores por campo y accesibilidad (aria-describedby, touch targets >= 44px)
- [x] Task: Integrar acceso a Gestión de Canchas en `/admin/index.astro`
  - [x] Agregar `StatCard` o conteo de canchas en el dashboard
  - [x] Agregar tarjeta `ActionCard` para "Gestión de Canchas" y "Nueva Cancha"
- [x] Task: Phase Verification & Checkpoint (Refer to workflow.md)

## Phase 4: Vistas y Operaciones CRUD en Administración
- [x] Task: Implementar listado de canchas en `src/pages/admin/fields/index.astro`
  - [x] Consultar canchas con columnas explícitas y conteo de partidos asociados
  - [x] Renderizar tabla responsive con badges para superficie, links a maps y botones de acción
  - [x] Implementar modal o diálogo DaisyUI de confirmación para eliminación
  - [x] Manejar estado vacío y estado de error con `ErrorRetry.astro`
- [x] Task: Implementar alta de cancha en `src/pages/admin/fields/create.astro`
  - [x] Manejar POST con SSR y validación server-side
  - [x] Redireccionar con toast de confirmación o renderizar errores de validación
- [x] Task: Implementar edición de cancha en `src/pages/admin/fields/edit/[id].astro`
  - [x] Cargar datos iniciales de la cancha con columnas explícitas (404 si no existe)
  - [x] Manejar POST de actualización con validación server-side y redirección
- [x] Task: Implementar acción de eliminación segura
  - [x] Ejecutar comprobación de partidos asociados antes de proceder
  - [x] Si posee partidos: rechazar con toast de advertencia claro
  - [x] Si no posee partidos: ejecutar `delete` y retornar confirmación
- [x] Task: Phase Verification & Checkpoint (Refer to workflow.md)

## Phase 5: Verificación Integral y QA
- [x] Task: Ejecutar suite de pruebas y chequeo de calidad
  - [x] Ejecutar `npm run test:run` para validar todos los tests unitarios
  - [x] Ejecutar `npm run build` para asegurar compilación limpia sin errores de TypeScript
- [x] Task: Verificación manual de experiencia de usuario y responsive
  - [x] Validar altas, modificaciones y bloqueos de eliminación en vista móvil y escritorio
  - [x] Validar compatibilidad con cambio de tema claro/oscuro
- [x] Task: Phase Verification & Checkpoint (Refer to workflow.md)
