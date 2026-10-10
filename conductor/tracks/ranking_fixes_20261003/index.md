# Track: Client-Side Interactivity, Filters, UI Refinements & Admin Forms

## Overview
Corrección exhaustiva de interactividad cliente (filtros y botón compartir imagen) con `ClientRouter` de Astro en `ranking.astro`, `matches.astro`, `fields.astro`, `players/index.astro`, `BadgeGrid.astro`, ocultamiento de barra en `calendar.astro`, controles sticky en `teams-builder.astro`, depuración de emojis y espaciado en `hall-of-fame.astro`, corrección de nombre redundante y gráficos en `players/[id].astro`, hover en `PlayerFutCard.astro`, eliminación del outline tosco de focus en inputs de DaisyUI, corrección de vista previa en creación de partidos y estados de carga en formularios admin.

## References
- [Specification](./spec.md)
- [Implementation Plan](./plan.md)
- [Metadata](./metadata.json)

## Linked GitHub Issues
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
