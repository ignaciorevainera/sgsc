# Plan de Implementación: Correcciones UI/UX (Issues #36 y #37)

## Phase 1: Issue #36 — Indicador de foco redondeado en inputs [checkpoint: 2e8c059]
- [x] Task: Auditar selectores de inputs y estilos de foco actuales
  - [x] Revisar `src/styles/accessibility.css`, `src/styles/global.css`, el buscador global y `src/pages/login.astro`
  - [x] Identificar dónde `input:focus-visible` u otros estilos generan outline rectangular
- [x] Task: Escribir tests para reglas de foco en inputs (Red Phase) (2e8c059)
  - [x] Crear test en `tests/unit/` verificando que los estilos globales/accesibilidad suprimen el outline rectangular en inputs dentro de `.input` y conservan indicador de foco visible con `--color-primary`
  - [x] Ejecutar `CI=true npm run test:run` y confirmar que el test falla inicialmente
- [x] Task: Implementar corrección de foco en CSS / componentes (Green Phase) (2e8c059)
  - [x] Actualizar `src/styles/accessibility.css` y `src/styles/global.css` para desactivar el outline rectangular del `<input>` interno y aplicar indicador redondeado (`border-color` / `ring` con `var(--color-primary)`) en `:focus-within` / `:focus-visible`
  - [x] Verificar que todos los tests unitarios pasan (`CI=true npm run test:run`)
- [x] Task: Phase Verification & Checkpoint (Refer to workflow.md)

## Phase 2: Issue #37 — Ícono de iOS y favicon en modo oscuro [checkpoint: 5c5fa42]
- [x] Task: Auditar assets de íconos y configuración en layout
  - [x] Inspeccionar `public/apple-touch-icon.png`, `public/favicon.svg`, `public/site.webmanifest` y los `<link>` del layout principal
  - [x] Determinar cómo iOS y el navegador renderizan el ícono en modo oscuro
- [x] Task: Escribir tests para assets y configuración de íconos (Red Phase) (5c5fa42)
  - [x] Crear test en `tests/unit/` verificando que `public/favicon.svg` no invierte la pelota blanca en `prefers-color-scheme: dark` y que las referencias a `apple-touch-icon.png` / manifest son válidas
  - [x] Ejecutar `CI=true npm run test:run` y confirmar que el test falla inicialmente
- [x] Task: Corregir ícono de iOS y `favicon.svg` (Green Phase) (5c5fa42)
  - [x] Actualizar `public/favicon.svg` para eliminar/ajustar `filter: invert(100%)` manteniendo la pelota blanca en modo oscuro
  - [x] Corregir `public/apple-touch-icon.png` y/o su configuración en el layout para preservar la pelota blanca en iOS dark mode y el contraste en light mode
  - [x] Verificar build y tests (`CI=true npm run test:run` y `npm run build`)
- [x] Task: Phase Verification & Checkpoint (Refer to workflow.md)
