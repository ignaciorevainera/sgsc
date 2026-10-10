# Track Implementation Plan: Client-Side Interactivity, Filters, UI Refinements & Admin Forms

## Phase 1: Ranking, Filtros Globales y Share (#1, #2, #3, #4, #5)
- [x] Task: Actualizar ciclo de vida de scripts en ranking.astro
  - [x] Envolver obtención de elementos y listeners en `document.addEventListener("astro:page-load", setup)` en `src/pages/ranking.astro`
- [x] Task: Actualizar ciclo de vida y captura en ShareButtons.astro y share.ts
  - [x] Envolver inicialización en `astro:page-load` con guard `data-bound` en `src/components/features/ux/ShareButtons.astro`
  - [x] Manejo de portapapeles y fallback de descarga
- [x] Task: Normalizar filtros en matches.astro, fields.astro y players/index.astro
  - [x] Envolver listeners en `document.addEventListener("astro:page-load", ...)` en `src/pages/matches.astro`
  - [x] Envolver listeners en `document.addEventListener("astro:page-load", ...)` en `src/pages/fields.astro`
  - [x] Envolver listeners en `document.addEventListener("astro:page-load", ...)` en `src/pages/players/index.astro`
- [x] Task: Phase Verification & Checkpoint (Refer to workflow.md)

## Phase 2: Calendario, Teams-Builder, Medallas y Focus UI (#6, #7, #8, #13, #17)
- [x] Task: Ocultar barra de desplazamiento en main globalmente (#6, #17)
  - [x] Añadir utilidades de ocultamiento de scrollbar en `src/layouts/Main.astro`
- [x] Task: Corregir posicionamiento sticky en teams-builder.astro (#7)
  - [x] Ajustar el contenedor de controles para evitar solapamiento sobre la grilla de jugadores
- [x] Task: Corregir filtrado en BadgeGrid.astro (#8)
  - [x] Envolver filtros en `astro:page-load` y alinear categorías de grupos con `PROGRESSIVE_BADGES`
- [x] Task: Remover outline tosco en inputs y selects en global.css (#13)
  - [x] Sobrescribir `:focus` y `:focus-within` en `src/styles/global.css` para eliminar `outline: 2px solid ...` y `outline-offset: 2px` de DaisyUI 5
- [x] Task: Phase Verification & Checkpoint (Refer to workflow.md)

## Phase 3: Hall of Fame, Detalle de Jugador y Formularios Admin (#9, #10, #11, #12, #14, #15)
- [x] Task: Refactor visual en hall-of-fame.astro (#9)
  - [x] Remover emojis (👑, 🤝) y agregar espaciado entre avatar y nickname de líderes
- [x] Task: Ajustes en PlayerFutCard.astro (#12)
  - [x] Mover clase `group` a `<Tag>` para activar "Ver perfil" al hover sobre cualquier área de la carta
- [x] Task: Limpieza y gráficos en players/[id].astro (#10, #11)
  - [x] Remover `<h1>` visible redundante manteniendo `sr-only`
  - [x] Recrear instancias de Chart.js bajo `astro:page-load` para evitar canvas en blanco
- [x] Task: Reparar creación de partidos en admin/matches/create.astro (#14)
  - [x] Corregir `resultVal` a `resultInput.value` en la llamada a `buildMatchPreview`
  - [x] Envolver scripts cliente de preview, confirmación y buscador en `astro:page-load`
- [x] Task: Implementar estados de carga (DaisyUI) y toasts en formularios admin (#15)
  - [x] Añadir spinner `.loading .loading-spinner` y deshabilitado temporal en `#btnPreview` y `#btnConfirm`
  - [x] Añadir spinner en botón submit de `admin/matches/edit/[id].astro`, `admin/players/create.astro` y `admin/players/edit/[id].astro`
  - [x] Coordinar respuesta con ToastContainer ante éxito o error
- [x] Task: Suite completa de pruebas y build
  - [x] Ejecutar tests unitarios (`npm run test:run`)
  - [x] Verificar build (`npm run build`)
- [x] Task: Phase Verification & Checkpoint (Refer to workflow.md)
