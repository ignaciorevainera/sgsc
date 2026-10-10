# Track Specification: Client-Side Interactivity, Filters, UI Refinements & Admin Forms

## Overview
Corrección exhaustiva de interactividad cliente con Astro View Transitions (`ClientRouter`) en filtros (`ranking.astro`, `matches.astro`, `fields.astro`, `players/index.astro`, `BadgeGrid.astro`), portapapeles en `ShareButtons.astro`, scrollbar en `calendar.astro`, controles en `teams-builder.astro`, depuración en `hall-of-fame.astro`, nombres y gráficos en `players/[id].astro`, hover en `PlayerFutCard.astro`, outline en inputs de DaisyUI, y reparación del formulario de creación de partidos y estados de carga en administración.

## GitHub Issues Asociadas
- [#1: fix(ranking): filtros y ordenamiento no responden tras navegación por ClientRouter](https://github.com/ignaciorevainera/sgsc/issues/1)
- [#2: fix(share): botón Copiar imagen no copia al portapapeles y falla en tablas con overflow](https://github.com/ignaciorevainera/sgsc/issues/2)
- [#3: fix(ux): filtros en partidos, canchas y jugadores pierden interactividad con ClientRouter](https://github.com/ignaciorevainera/sgsc/issues/3)
- [#4: fix(matches): filtros no se pueden cambiar ni limpiar tras su aplicación con ClientRouter](https://github.com/ignaciorevainera/sgsc/issues/4)
- [#5: fix(fields): filtros de ciudad y orden no se pueden cambiar ni limpiar con ClientRouter](https://github.com/ignaciorevainera/sgsc/issues/5)
- [#6: fix(calendar): ocultar barra de desplazamiento en main al seleccionar un día con partido](https://github.com/ignaciorevainera/sgsc/issues/6)
- [#7: fix(teams-builder): controles de selección cubren jugadores por posición sticky antinatural](https://github.com/ignaciorevainera/sgsc/issues/7)
- [#8: fix(badges): filtros de categorías en medallas no funcionan y siempre muestran todas](https://github.com/ignaciorevainera/sgsc/issues/8)
- [#9: style(hall-of-fame): remover emojis decorativos y aumentar separación entre avatar y nombre](https://github.com/ignaciorevainera/sgsc/issues/9)
- [#10: fix(players): remover nombre redundante al costado de la PlayerFutCard en detalle de jugador](https://github.com/ignaciorevainera/sgsc/issues/10)
- [#11: fix(players): gráficos en blanco y botón copiar imagen inactivo en perfil de jugador](https://github.com/ignaciorevainera/sgsc/issues/11)
- [#12: fix(players): label 'ver perfil' debe mostrarse al hacer hover sobre toda la carta PlayerFutCard](https://github.com/ignaciorevainera/sgsc/issues/12)
- [#13: style(ui): remover outline tosco de DaisyUI al hacer focus en inputs y selects](https://github.com/ignaciorevainera/sgsc/issues/13)
- [#14: fix(admin): formulario de creación de partidos no reacciona por ReferenceError y ciclo de vida](https://github.com/ignaciorevainera/sgsc/issues/14)
- [#15: feat(admin): estados de carga con spinner DaisyUI y toast en botones de confirmación y previsualización](https://github.com/ignaciorevainera/sgsc/issues/15)

## Functional Requirements
- **FR-1**: En `src/pages/ranking.astro`, enlazar listeners de filtros en `astro:page-load`.
- **FR-2**: En `src/pages/matches.astro`, enlazar listeners de filtros en `astro:page-load` y asegurar botón "Limpiar filtros".
- **FR-3**: En `src/pages/fields.astro`, enlazar listeners de `#city` y `#sort-fields` en `astro:page-load`.
- **FR-4**: En `src/pages/players/index.astro`, enlazar búsqueda y ordenamiento en `astro:page-load`.
- **FR-5**: En `src/components/features/ux/ShareButtons.astro` y `src/lib/ux/share.ts`, enlazar en `astro:page-load`, manejo seguro de portapapeles y fallback automático a descarga.
- **FR-6**: En `src/pages/calendar.astro`, ocultar barra de scroll en `main` al abrir `#match-detail-panel`.
- **FR-7**: En `src/pages/teams-builder.astro`, corregir sticky del panel de controles para que no tape los jugadores de la grilla.
- **FR-8**: En `src/components/features/gamification/BadgeGrid.astro`, inicializar filtros bajo `astro:page-load` y mapear correctamente categorías de `PROGRESSIVE_BADGES`.
- **FR-9**: En `src/pages/hall-of-fame.astro`, remover emojis decorativos (👑, 🤝) y añadir separación vertical adecuada entre avatar y nickname.
- **FR-10**: En `src/pages/players/[id].astro`, remover el encabezado `<h1>` visible redundante que acompaña a `PlayerFutCard`.
- **FR-11**: En `src/pages/players/[id].astro`, inicializar Chart.js bajo `astro:page-load` recreando los gráficos limpiamente tras cada navegación.
- **FR-12**: En `src/components/players/PlayerFutCard.astro`, asegurar que el hover sobre cualquier parte de la tarjeta active `hintLabel`.
- **FR-13**: En `src/styles/global.css`, sobrescribir el outline por defecto de DaisyUI 5 en `:focus` y `:focus-within` para inputs, selects y textareas, aplicando un estilo limpio y armonioso sin offset tosco.
- **FR-14**: En `src/pages/admin/matches/create.astro`, corregir la variable `resultVal` no definida a `resultInput.value`, y envolver la inicialización de scripts cliente en `astro:page-load`.
- **FR-15**: Implementar estados de carga con spinners de DaisyUI (`.loading .loading-spinner`) y toasts de retroalimentación en botones de acción de formularios en `admin/matches/create.astro`, `admin/matches/edit/[id].astro`, `admin/players/create.astro` y `admin/players/edit/[id].astro`.

## Acceptance Criteria
- [ ] En `/admin/matches/create`, al cargar datos y presionar "Previsualizar Partido", se abre correctamente el modal con la vista previa y sin errores de consola.
- [ ] Al confirmar o enviar formularios de partidos y jugadores en el panel admin, los botones muestran estado de carga (spinner DaisyUI) y se despliega el toast correspondiente.
- [ ] Todos los filtros en las distintas secciones responden adecuadamente al cambio y a la limpieza tras navegaciones.
- [ ] El botón de compartir imagen copia al portapapeles o descarga sin excepciones.
- [ ] No aparece barra de desplazamiento innecesaria en `main` en `calendar.astro`.
- [ ] En `teams-builder.astro`, los controles no tapan las tarjetas de jugadores al scrollear.
- [ ] En `hall-of-fame.astro`, no hay emojis y los nombres no están pegados al avatar.
- [ ] En `players/[id].astro`, no hay nombre redundante y los gráficos cargan correctamente.
- [ ] En `PlayerFutCard.astro`, el hover en cualquier sector de la carta ilumina "Ver perfil".
- [ ] Al hacer focus en cualquier input o select, no se muestra el outline tosco exterior de 2px de DaisyUI.
- [ ] Tests de Vitest y build SSR sin fallos.
