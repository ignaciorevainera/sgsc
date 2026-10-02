# Informe de Auditoría: UX/UI, Sistema de Diseño y Accesibilidad (R4)

**Fecha**: 2026-09-25  
**Explorador**: UX/UI & Accessibility Explorer (`explorer_ux_r1`)  
**Proyecto**: Solo Gente Súper Comprometida (SGSC)  
**Alcance**: Auditoría integral read-only de tokens semánticos (DaisyUI 5 + Tailwind CSS 4), estados de la UI (carga, error, vacío), diseño adaptativo móvil y accesibilidad WCAG 2.1 AA.  
**Referencias normativas**: `DESIGN.md`, `AGENTS.md`, WCAG 2.1 AA, Skills `ui-ux-pro-max`, `anti-ui-slop`, `daisyui`.

---

## 1. Observación (Observations)

A continuación se detallan las observaciones técnicas y evidencias empíricas relevadas directamente del código fuente:

### 1.1 Cumplimiento de Tokens Semánticos (DaisyUI 5 + Tailwind CSS 4)
- **Fallo crítico en regla global de foco (`src/styles/accessibility.css:7`)**:
  ```css
  /* Focus indicators for all interactive elements */
  a:focus-visible,
  button:focus-visible,
  input:focus-visible,
  select:focus-visible,
  [role="button"]:focus-visible {
    outline: 2px solid oklch(var(--p));
    outline-offset: 2px;
  }
  ```
  La variable `--p` pertenece a la especificación de DaisyUI 4. En DaisyUI 5 (declarado en `package.json:41` como `^5.5.14` y en `global.css:5`), la variable semántica primaria es `--color-primary`. Dado que `--p` no está definida en ningún archivo del proyecto (`src/styles/global.css`), el valor CSS `oklch(var(--p))` es sintácticamente inválido y descartado por los navegadores en tiempo de ejecución, eliminando el anillo de foco personalizado global.
- **Colores hardcodeados de paleta Tailwind y pérdida de contraste en modo oscuro**:
  - En `src/pages/admin/players/index.astro:79, 88, 97`: uso de `text-blue-500`, `text-green-500`, `text-purple-500` en lugar de tokens DaisyUI (`text-info`, `text-success`, `text-secondary`).
  - En `src/pages/admin/matches/index.astro:106, 115`: uso de `text-slate-500` y `text-slate-700`. En modo oscuro (`data-theme="dark"` sobre fondo `#1d232a`), `text-slate-700` (`#334155`) tiene un ratio de contraste de ~1.3:1 contra el fondo base, violando el umbral de 4.5:1 de WCAG 1.4.3.
  - En `src/pages/teams.astro:171, 194`: tarjeta de "Claros" con `card bg-slate-50 border-slate-200` y filas con `bg-white text-slate-700` sin variantes `dark:`. Al alternar a tema oscuro, la tarjeta permanece en blanco brillante generando deslumbramiento e inconsistencia visual extrema.
  - En `src/pages/teams-builder.astro:413-427`: el script del cliente inyecta dinámicamente nodos DOM con clases fijas `bg-slate-50`, `bg-white`, `text-slate-700` para el equipo claro, ignorando el tema activo.
  - En `src/components/MatchCard.astro:86, 108`: clases `ring-emerald-400` en lugar del token `ring-success`.
  - En `package.json:22`: `@fontsource/poppins` está instalado como dependencia, pero `DESIGN.md:48` confirma que es código muerto sin importación en `global.css` ni en plantillas.
- **Arquitectura de tematización redundante y conflictiva**:
  - En `src/layouts/Main.astro:142`, se importa e invoca `theme-change` (`themeChange(false)`).
  - En `src/components/shared/Header.astro:270`, el input utiliza la clase nativa de DaisyUI 5 `class="theme-controller"` con `value="dark"`.
  - En `src/layouts/Main.astro:109-118` y `src/components/shared/Header.astro:309-319`, existen scripts manuales adicionales que manipulan `data-theme` y `localStorage.setItem("theme", ...)`.
  - En `src/layouts/Main.astro:49`, `<html lang="es" data-theme="light">` junto al script en línea línea 110 (`if (localStorage.getItem("theme") === null) document.documentElement.setAttribute("data-theme", "light")`) fuerzan el tema claro a nuevos visitantes, anulando la directiva de DaisyUI `dark --prefersdark` (`global.css:6`) y la preferencia del sistema operativo del usuario.
  - En `src/layouts/Main.astro:86, 91`, los metatags `<meta name="theme-color" content="#570df8" media="(prefers-color-scheme: light)" />` están anclados a `prefers-color-scheme` en lugar de sincronizarse con el cambio dinámico de tema vía JavaScript.
- **Eliminación global de barra de desplazamiento (`src/styles/global.css:16-22`)**:
  - `html { scrollbar-width: none; }` y `html::-webkit-scrollbar { display: none; }` eliminan la barra de desplazamiento en todo el sitio, eliminando la pista visual de posición y affordance de scroll en páginas de tablas y estadísticas extensas.

---

### 1.2 Manejo de Estados (Carga, Error y Vacío)
- **Vistas con omisión total de captura de errores**:
  - `src/pages/awards.astro:17-27`: consultas `Promise.all` a `view_player_stats_yearly` y `view_player_stats_all_time` sin bloque `try/catch` ni comprobación de `{ error }`.
  - `src/pages/admin/players/index.astro:9-15` y `src/pages/admin/matches/index.astro:10-21`: no extraen `{ error }`. Ante un fallo de base de datos o timeout, `players` o `matches` resultan `null`, activando falsamente el estado vacío "No hay jugadores/partidos registrados aún", ocultando el incidente al administrador.
  - `src/pages/versus.astro:14-19` y `src/pages/teams-builder.astro:15-18`: consultas de inicialización sin validación de error.
- **Estados vacíos faltantes**:
  - `src/pages/awards.astro:57-61`: si ningún jugador cumple los criterios para Jugador del Mes/Semana (`potm.length === 0`) y no se detectan narrativas, la página se renderiza completamente en blanco bajo el encabezado, sin componente `EmptyState` ni `Alert`.
  - `src/pages/teams-builder.astro:330`: cuando el usuario intenta armar equipos con menos jugadores que el mínimo requerido, se invoca `alert(...)` nativo del navegador (`alert('¡Se necesitan al menos ${minPlayers} jugadores!')`) en lugar de un toast o componente de estado integrado en la UI.
- **Estados de carga y componente `Skeleton` inerte**:
  - `src/components/features/ux/Skeleton.astro:1-69` define variantes para tarjetas, filas de tabla y listas, pero tiene **0 referencias y 0 usos** en todo el proyecto.
  - En las páginas con filtros interactivos (`ranking.astro:327`, `matches.astro:308`, `fields.astro:186`, `players/index.astro:154`, `versus.astro:352`), los cambios de filtro ejecutan `window.location.href = url.toString()`, forzando recargas completas que no disparan los hooks de `ClientRouter` (`astro:before-preparation`), dejando al usuario sin barra de progreso (`NavigationProgressBar.astro`), spinners ni skeletons durante la espera del SSR.
  - En `src/pages/login.astro:111`, el botón de submit no cuenta con indicador de carga (`loading loading-spinner`) ni estado deshabilitado tras el clic, permitiendo múltiples envíos mientras Supabase procesa las credenciales.

---

### 1.3 Diseño Adaptativo y Usabilidad Móvil
- **Objetivos táctiles reducidos (< 44x44px)**:
  - En `src/pages/teams-builder.astro:81, 94`: botones `#guest-minus` y `#guest-plus` con clases `btn-xs btn-square` (dimensiones reales de 24x24px).
  - En `src/pages/admin/matches/create.astro:298, 310, 321` y `edit/[id].astro:351, 362, 373`: selectores de equipo en la grilla de convocatoria usan `radio radio-xs sm:radio-sm` (16x16px en móviles), ubicados a corta distancia entre sí, generando alto riesgo de toque erróneo.
  - En `src/pages/admin/players/index.astro:130`: enlaces de edición de jugador conformados únicamente por `<Icon size={20} />` sin padding (touch target de 20x20px).
  - En `src/pages/admin/matches/index.astro:124, 142`: enlaces de video y edición con iconos de 20px sin contenedor mínimo de 44px.
  - En `src/components/features/calendar/ContributionGraph.astro:112-126`: botones de días con clases `h-3.5 w-3.5` (14x14px en móvil), impidiendo interacción táctil precisa.
  - En `src/pages/index.astro:120, 195`: botones de acceso a tabla e historial utilizan `btn-xs` (24px de altura).
  - En `src/components/features/ux/FilterBar.astro:24, 39`: el botón de limpiar filtros se reduce en móviles (`<sm`) a modo icon-only con `btn-sm` (32px de altura).
- **Tipografías inferiores a 12px (Violación de legibilidad móvil)**:
  - Clases arbitrarias `text-[10px]`, `text-[9px]` y `text-[11px]` en:
    - `src/components/players/PlayerFutCard.astro:50, 82, 86, 92, 96, 106` (`text-[9px]` y `text-[11px]`).
    - `src/pages/teams-builder.astro:122` (`text-[10px] font-bold text-base-content/50`).
    - `src/components/admin/PlayerFormFields.astro:30` (`text-[10px]`).
    - `src/pages/admin/matches/create.astro:103, 118, 139, 154, 181, 207` (`text-[10px]`).
    - `src/components/features/calendar/ContributionGraph.astro:59, 75` (`text-[10px]`).
    En dispositivos de alta densidad móvil, los textos en 9px y 10px con opacidades reducidas resultan ilegibles para usuarios con fatiga visual o presbicia.
- **Ancho del contenedor público vs. tablas de datos (`src/layouts/Main.astro:46`)**:
  - `mainWidthClass = contentWidth === "admin" ? "max-w-[80ch] lg:max-w-7xl" : "max-w-[80ch]"`.
  - En vistas como `/ranking` (que no es admin), la tabla `StandingsTable` con hasta 12 columnas en modo detallado queda restringida a `80ch` (~720px) en pantallas de escritorio grandes (1080p, 1440p), obligando a comprimir datos o provocar desplazamiento horizontal innecesario cuando hay suficiente espacio de pantalla disponible.
- **Desplazamiento horizontal por teclado en contenedores con desbordamiento**:
  - `src/components/shared/TableWrapper.astro:9-13` y `src/components/features/calendar/ContributionGraph.astro:52`: poseen `overflow-x-auto`, pero carecen de `tabindex="0"`, `role="region"` y `aria-label`, impidiendo que usuarios que navegan exclusivamente con teclado puedan desplazarse horizontalmente por las tablas o el gráfico de 52 semanas usando las flechas de dirección.

---

### 1.4 Accesibilidad (WCAG 2.1 AA)
- **Foco invisible en controles ocultos con `sr-only` (WCAG 2.4.7)**:
  - En `src/pages/admin/matches/create.astro:162, 189, 215`: radios de resultado (`value="light"`, `"draw"`, `"dark"`) ocultos con `class="sr-only"`. Los contenedores `<label>` carecen de clases `:focus-within:ring-2`, provocando que al tabular no exista retroalimentación visual de foco.
  - En `src/components/features/gamification/BadgeGrid.astro:28`: checkboxes de filtrado de medallas con `class="sr-only"` dentro de etiquetas `<label>` sin indicador de foco visible.
- **Formularios, etiquetas y asociaciones accesibles (WCAG 1.3.1, 3.3.2, 4.1.2)**:
  - En `src/pages/login.astro:65, 90`: etiquetas `<label for="email" class="label sr-only">` y `<label for="password" class="label sr-only">` están ocultas visualmente, dependiendo exclusivamente de los atributos `placeholder`.
  - En `src/components/admin/PlayerFormFields.astro:42-164`: los campos `nickname`, `first_name`, `last_name`, `birth_date` y `preferred_foot` no poseen atributo `id` ni están asociados a un `<label for="...">`. Están envueltos en `<fieldset>` con `<legend>`, lo cual nombra el grupo pero no provee un nombre accesible explícito al control para lectores de pantalla. Además, los mensajes de error (`err(...)`) carecen de `id` y los inputs no implementan `aria-describedby` que los referencie.
  - En `src/pages/admin/matches/create.astro:294-323` y `edit/[id].astro:347-376`: los radios de asignación de equipo ("none", "light", "dark") carecen de `aria-label` descriptivo individual. Un lector de pantalla anuncia "Radio button none" sin contextualizar qué jugador se está asignando.
- **Jerarquía de encabezados rota (WCAG 1.3.1 y `DESIGN.md:119`)**:
  - `src/pages/matches.astro`: `Title.astro` genera `<h1>Historial de Partidos</h1>`. Los años de temporada están en `<span>` dentro de `<div>` (líneas 266-271). Dentro de cada tarjeta `MatchCard.astro:88, 110`, los equipos están etiquetados como `<h3 class="sr-only">Equipo Claro/Oscuro</h3>`. Existe un salto directo de `h1` a `h3`, violando la regla explícita de `DESIGN.md` "Saltos de jerarquia de headings (h1 -> h3)".
  - `src/pages/players/[id].astro:444`: el único `h1` del perfil es `<h1 class="sr-only">{player.nickname}</h1>`. No existe un encabezado `h1` visible en la interfaz para usuarios videntes.
  - `src/pages/hall-of-fame.astro:409, 500`: las etiquetas `<h2>` están aplicadas a los apodos de los jugadores ganadores (`{leader.nickname}`) en lugar de a las categorías de premiación ("Leyenda Absoluta", "El Talismán"), destruyendo la estructura de navegación semántica de la página.
- **Estructura semántica de tablas ausente (WCAG 1.3.1)**:
  - En `src/pages/admin/players/index.astro:43-140`, `src/pages/admin/matches/index.astro:49-152` y `src/pages/players/[id].astro:899-952`: los datos tabulares se maquetan exclusivamente con `<div>` y CSS Grid sin elementos `<table>`, `<thead>`, `<tbody>`, `<tr>`, `<th>`, `<td>` ni atributos ARIA `role="table"`, impidiendo a tecnologías asistivas leer filas, columnas y encabezados asociados.
  - En `src/components/ranking/StandingsTable.astro:160-168`, `src/pages/players/[id].astro:987-995` y `src/components/features/stats/RivalryTimeline.astro:20-22`: las secuencias de resultados (racha/forma) se renderizan como `<div>` o `<span>` redondeados vacíos sin texto ni `aria-label`, transmitiendo el resultado exclusivamente por color verde/amarillo/rojo (Violación WCAG 1.4.1 Uso del Color).
- **Controles sin nombre accesible o nombres incorrectos (WCAG 1.1.1, 4.1.2)**:
  - `src/pages/admin/players/index.astro:130`: enlace de edición sin `aria-label` (solo `title="Editar jugador"` sin especificar el nombre del jugador).
  - `src/pages/admin/matches/index.astro:124, 142`: enlaces de video y edición sin `aria-label` contextualizado con la fecha del partido.
  - `src/components/features/ux/SearchCommandPalette.astro:37` y `KeyboardShortcutsModal.astro:34`: `<form method="dialog" class="modal-backdrop"><button>close</button></form>` contiene la cadena hardcodeada en inglés "close" sin ocultar ni etiquetar en español.
  - `src/components/features/ux/Pagination.astro:25, 45`: contenedor `<div>` en lugar de `<nav aria-label="Paginación">`; enlace de página activa carece de `aria-current="page"`.
  - `src/components/features/ux/Breadcrumb.astro:27`: el elemento de la página actual carece de `aria-current="page"`.
  - `src/components/shared/Header.astro:79, 105`: uso de `role="menu"` y `role="menubar"` en navegación web estándar sin soporte de teclas de cursor (patrón WAI-ARIA incorrecto para navegación por enlaces).
  - `src/components/shared/Header.astro:221-235`: `<form ... class="btn btn-ghost text-error w-full"><button type="submit" ...>` genera un botón anidado dentro de un elemento con rol implícito de botón.
- **Animaciones continuas sin respeto a reducción de movimiento (WCAG 2.2.2, 2.3.3)**:
  - En `src/pages/hall-of-fame.astro:401, 477`: emojis de coronas y apretones de manos con `class="animate-bounce"` sin soporte de `motion-reduce:animate-none`, corriendo de manera infinita sin control de pausa.

---

## 2. Cadena Lógica (Logic Chain)

1. **De la Observación 1.1 a la Invalidez del Anillo de Foco Global**:
   - `src/styles/accessibility.css:7` declara `outline: 2px solid oklch(var(--p))`.
   - En la migración de DaisyUI 4 a DaisyUI 5, las variables internas de color cambiaron de `--p`, `--s`, `--b1` al estándar CSS `--color-primary`, `--color-secondary`, etc.
   - Dado que `--p` nunca se declara, `var(--p)` resuelve a valor no definido, haciendo que `oklch()` sea inválido. El navegador descarta la propiedad completa.
   - **Consecuencia**: El mecanismo central de foco accesible del proyecto está completamente roto. Al navegar con teclado (`Tab`), los elementos interactivos pierden el indicador de foco o dependen del valor por defecto del navegador que muchas veces es anulado por resets de Tailwind CSS 4.

2. **De la Observación 1.1 a los Fallos de Contraste y Deslumbramiento en Modo Oscuro**:
   - `src/pages/admin/matches/index.astro:115` aplica `text-slate-700` (`#334155`) al icono del equipo oscuro.
   - El fondo base de DaisyUI dark es `#1d232a`. El contraste resultante es de 1.34:1, muy por debajo del mínimo de 4.5:1 exigido por WCAG 1.4.3 para texto y gráficos esenciales.
   - `src/pages/teams.astro:171, 194` fija `bg-slate-50` y `bg-white` en la tarjeta de Claros sin tokens semánticos adaptativos.
   - **Consecuencia**: Al activar modo oscuro, el usuario experimenta una tarjeta blanca cegadora en medio de una página oscura, y elementos clave como iconos de partido se vuelven casi invisibles.

3. **De la Observación 1.2 a la Vulnerabilidad de Experiencia en Estados de Error y Carga**:
   - Las consultas en `src/pages/admin/players/index.astro:9`, `src/pages/admin/matches/index.astro:10` y `src/pages/awards.astro:17` no verifican `{ error }`.
   - Ante fallos de conexión o timeout de Supabase, las páginas admin muestran "No hay jugadores registrados aún", haciendo creer al administrador que los datos fueron borrados en vez de alertar sobre un error de red.
   - En `awards.astro`, un fallo o ausencia de candidatos produce una pantalla completamente blanca sin ninguna retroalimentación.
   - **Consecuencia**: Falta de resiliencia de la interfaz, desorientación del usuario y ausencia de mecanismos de recuperación (`ErrorRetry`).

4. **De la Observación 1.2 y 1.3 a la Pérdida de Fluidez SPA por `window.location.href`**:
   - `ranking.astro:327`, `matches.astro:308`, `fields.astro:186`, `players/index.astro:154`, y `versus.astro:352` ejecutan `window.location.href = url.toString()` para filtrar.
   - `window.location.href` desencadena una navegación tradicional completa (hard reload), destruyendo el ciclo de vida de `ClientRouter` de Astro.
   - `NavigationProgressBar.astro` escucha el evento `astro:before-preparation`, el cual no se emite durante recargas forzadas.
   - **Consecuencia**: El usuario experimenta un parpadeo en blanco y una espera sin indicador de carga, perdiendo los beneficios de la transición fluida de Astro SSR.

5. **De la Observación 1.3 a la Frustración en Dispositivos Móviles (Touch Targets & Tipografía)**:
   - Los radios de convocatoria en `create.astro:298` miden 16x16px (`radio-xs`), y los botones de sumar/restar invitados en `teams-builder.astro:81, 94` miden 24x24px (`btn-xs`).
   - El estándar ergonómico táctil (WCAG 2.5.5 y Apple/Google HIG) establece un área interactiva mínima de 44x44px.
   - Textos como `text-[9px]` y `text-[10px]` en fichas y tarjetas (`PlayerFutCard.astro:50`) violan la escala de legibilidad mínima recomendada de 12px.
   - **Consecuencia**: Dificultad para operar la carga de partidos y el armado de equipos desde teléfonos móviles, provocando pulsaciones accidentales y abandono.

6. **De la Observación 1.4 a la Inaccesibilidad para Tecnologías Asistivas**:
   - `create.astro` tiene 90 radios sin nombre accesible; `matches.astro` salta de `h1` a `h3`; las tablas de administración carecen de elementos `<table>` o roles ARIA; los dots de resultados no tienen texto descriptivo.
   - **Consecuencia**: Un usuario ciego o con baja visión que utilice NVDA, VoiceOver o TalkBack no puede entender quién juega en qué equipo, no puede navegar las temporadas por jerarquía de encabezados, y no recibe información sobre victorias o derrotas en las tablas de posiciones.

---

## 3. Matriz Consolidada de Hallazgos

| ID | Categoría | Severidad | Archivo(s) Afectado(s) | Líneas | Título Resumido |
|---|---|---|---|---|---|
| **UX-01** | Accesibilidad / Tokens | **Crítica** | `src/styles/accessibility.css` | 7 | Anillo de foco global roto por variable legacy `--p` no definida en DaisyUI 5 |
| **UX-02** | Accesibilidad / Foco | **Crítica** | `src/pages/admin/matches/create.astro`<br>`src/components/features/gamification/BadgeGrid.astro` | 162, 189, 215<br>28 | Foco invisible en radios y checkboxes ocultos con `sr-only` sin `:focus-within` |
| **UX-03** | Accesibilidad / Formularios | **Alta** | `src/pages/admin/matches/create.astro`<br>`src/pages/admin/matches/edit/[id].astro` | 248-265, 294-323<br>304-316, 347-376 | 90+ radio buttons de convocatoria sin `aria-label` ni encabezados accesibles de columna |
| **UX-04** | Móvil / Usabilidad | **Alta** | `src/pages/admin/matches/create.astro`<br>`src/pages/teams-builder.astro`<br>`src/pages/admin/players/index.astro`<br>`src/components/features/calendar/ContributionGraph.astro` | 298, 310, 321<br>81, 94<br>130-137<br>112-126 | Objetivos táctiles críticos inferiores a 44x44px (14px a 24px) en pantallas móviles |
| **UX-05** | Accesibilidad / Estructura | **Alta** | `src/pages/matches.astro`<br>`src/pages/players/[id].astro`<br>`src/pages/hall-of-fame.astro` | 115, 266-271<br>444<br>409, 500 | Salto de jerarquía de encabezados (`h1 -> h3`), ausencia de `h1` visible y headings en elementos erróneos |
| **UX-06** | Estados de UI | **Alta** | `src/pages/awards.astro`<br>`src/pages/admin/players/index.astro`<br>`src/pages/admin/matches/index.astro`<br>`src/components/features/ux/Skeleton.astro` | 17-27, 57-61<br>9-16, 144<br>10-21, 156<br>1-69 | Falta de captura de errores en consultas, estados vacíos desatendidos y componente `Skeleton` inerte (0 usos) |
| **UX-07** | Rendimiento / Transiciones | **Media** | `src/pages/ranking.astro`<br>`src/pages/matches.astro`<br>`src/pages/fields.astro`<br>`src/pages/players/index.astro` | 327<br>308<br>186<br>154 | Bypass de Astro ClientRouter mediante `window.location.href`, anulando feedback de carga |
| **UX-08** | Accesibilidad / Tablas | **Media** | `src/components/shared/TableWrapper.astro`<br>`src/pages/admin/players/index.astro`<br>`src/components/ranking/StandingsTable.astro`<br>`src/components/features/stats/RivalryTimeline.astro` | 9-13<br>43-140<br>160-168<br>20-22 | Tablas implementadas con `div` sin roles ARIA, desbordamiento sin foco por teclado e información transmitida únicamente por color |
| **UX-09** | Tokens / Tema | **Media** | `src/pages/teams.astro`<br>`src/pages/admin/matches/index.astro`<br>`src/pages/admin/players/index.astro`<br>`package.json` | 171, 194<br>115<br>79, 88, 97<br>22 | Colores hardcodeados en UI general, fallo de contraste en modo oscuro y dependencia muerta `@fontsource/poppins` |
| **UX-10** | Accesibilidad / Micro-UX | **Baja** | `src/pages/hall-of-fame.astro`<br>`src/pages/login.astro`<br>`src/components/features/ux/Pagination.astro`<br>`src/components/shared/Header.astro`<br>`src/styles/global.css`<br>`src/layouts/Main.astro` | 401, 477<br>65, 90<br>25, 45<br>79, 105, 221<br>16-22<br>49, 110, 142 | Animación infinita sin `motion-reduce`, labels `sr-only` en login, roles ARIA de menú indebidos, scrollbar oculto y triple capa de tema |

---

## 4. Fichas de Detalle y Recomendaciones Técnicas

### UX-01: Anillo de foco global roto por variable legacy `--p` no definida en DaisyUI 5
- **Severidad**: Crítica
- **Ubicación**: `src/styles/accessibility.css`, líneas 1-9
- **Impacto**: Afecta a todos los usuarios que navegan mediante teclado en la totalidad del sitio (WCAG 2.4.7 Nivel AA). Al fallar la expresión `oklch(var(--p))`, los elementos interactivos enfocados no muestran ningún anillo contrastado.
- **Propuesta Técnica**:
  Reemplazar la sintaxis obsoleta por la variable nativa de DaisyUI 5 o la utilidad directa de Tailwind 4:
  ```css
  /* src/styles/accessibility.css */
  a:focus-visible,
  button:focus-visible,
  input:focus-visible,
  select:focus-visible,
  [role="button"]:focus-visible {
    outline: 2px solid var(--color-primary);
    outline-offset: 2px;
  }
  ```

---

### UX-02: Foco invisible en radios y checkboxes ocultos con `sr-only`
- **Severidad**: Crítica
- **Ubicación**:
  - `src/pages/admin/matches/create.astro`, líneas 158-167, 185-194, 211-220
  - `src/components/features/gamification/BadgeGrid.astro`, líneas 27-31
- **Impacto**: El usuario que navega por teclado a través del formulario de creación de partido no tiene ninguna indicación visual de qué opción de resultado ("Ganó Claro", "Empate", "Ganó Oscuro") está seleccionando o enfocando.
- **Propuesta Técnica**:
  Agregar estilos de anillo al contenedor `<label>` cuando su input hijo recibe foco:
  ```astro
  <!-- src/pages/admin/matches/create.astro -->
  <label
    class="group has-[:checked]:border-success has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary has-[:focus-visible]:ring-offset-2 cursor-pointer rounded-xl border-2 ..."
  >
  ```
  Y en `BadgeGrid.astro:27`:
  ```astro
  <label class="btn btn-sm md:btn-md has-checked:btn-primary has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary has-[:focus-visible]:ring-offset-2 cursor-pointer rounded-xl">
  ```

---

### UX-03: 90+ radio buttons de convocatoria sin `aria-label` ni encabezados accesibles de columna
- **Severidad**: Alta
- **Ubicación**:
  - `src/pages/admin/matches/create.astro`, líneas 248-265, 294-323
  - `src/pages/admin/matches/edit/[id].astro`, líneas 300-317, 347-376
- **Impacto**: Un usuario de lector de pantalla no puede distinguir a qué jugador corresponde cada botón de opción, ni qué significa cada una de las tres columnas (No juega, Claro, Oscuro).
- **Propuesta Técnica**:
  1. En los encabezados de columna (`create.astro:251-264`), agregar textos descriptivos accesibles:
     ```astro
     <span class="sr-only">No convocado</span>
     <span class="flex justify-center">
       <Icon name="material-symbols:wb-sunny" aria-hidden="true" ... />
       <span class="sr-only">Equipo Claro</span>
     </span>
     <span class="flex justify-center">
       <Icon name="material-symbols:dark-mode" aria-hidden="true" ... />
       <span class="sr-only">Equipo Oscuro</span>
     </span>
     ```
  2. En cada radio input:
     ```astro
     <input
       type="radio"
       name={`player_${player.id}`}
       value="none"
       aria-label={`${player.nickname}: no convocado`}
       class="radio radio-sm radio-error"
       checked
     />
     <input
       type="radio"
       name={`player_${player.id}`}
       value="light"
       aria-label={`${player.nickname}: equipo claro`}
       class="radio radio-sm radio-warning"
     />
     <input
       type="radio"
       name={`player_${player.id}`}
       value="dark"
       aria-label={`${player.nickname}: equipo oscuro`}
       class="radio radio-sm radio-neutral dark:radio-primary"
     />
     ```

---

### UX-04: Objetivos táctiles críticos inferiores a 44x44px en pantallas móviles
- **Severidad**: Alta
- **Ubicación**:
  - `src/pages/teams-builder.astro:81, 94`
  - `src/pages/admin/matches/create.astro:298, 310, 321`
  - `src/pages/admin/players/index.astro:130`
  - `src/pages/admin/matches/index.astro:124, 142`
  - `src/components/features/calendar/ContributionGraph.astro:112-126`
- **Impacto**: Violación de WCAG 2.5.5 / 2.5.8 (Nivel AA) y directrices de diseño táctil móvil. Los botones de 14px a 24px provocan fallas de precisión táctil y errores recurrentes al cargar convocatorias o sumar invitados en campo.
- **Propuesta Técnica**:
  1. En `teams-builder.astro:81, 94`, sustituir `btn-xs btn-square` por `btn btn-ghost btn-sm sm:btn-md min-h-11 min-w-11 rounded-lg`.
  2. En `admin/players/index.astro:130` y `admin/matches/index.astro:124, 142`, envolver los enlaces en botones con tamaño mínimo:
     ```astro
     <a
       href={`/admin/players/edit/${player.id}`}
       class="btn btn-ghost btn-xs sm:btn-sm min-h-11 min-w-11 text-info rounded-lg flex items-center justify-center"
       aria-label={`Editar datos de ${player.nickname}`}
     >
       <Icon name="material-symbols:edit" size={20} aria-hidden="true" />
     </a>
     ```
  3. En `create.astro:298`, aumentar `radio-xs` a `radio-sm` e incorporar un padding envolvente táctil de 44px al contenedor `flex justify-center py-2`.

---

### UX-05: Salto de jerarquía de encabezados (`h1 -> h3`), ausencia de `h1` visible y headings mal asignados
- **Severidad**: Alta
- **Ubicación**:
  - `src/pages/matches.astro`, líneas 266-271
  - `src/pages/players/[id].astro`, línea 444
  - `src/pages/hall-of-fame.astro`, líneas 409, 500
- **Impacto**: Incumple `DESIGN.md:119` ("Saltos de jerarquia de headings h1 -> h3") y WCAG 1.3.1. Rompe la lectura estruturada por árbol de encabezados.
- **Propuesta Técnica**:
  1. En `matches.astro:267`, convertir el contenedor de año en encabezado `<h2>`:
     ```astro
     <h2 class="text-primary-content text-2xl font-black tracking-wider">
       {year}
     </h2>
     ```
  2. En `players/[id].astro:444`, eliminar `sr-only` o incorporar un encabezado `h1` estilizado visible sobre la tarjeta de perfil:
     ```astro
     <h1 class="text-2xl font-black uppercase sm:text-4xl text-base-content">
       {player.nickname}
     </h1>
     ```
  3. En `hall-of-fame.astro:409, 421`, asignar `<h2>` al título de la categoría ("Leyenda Absoluta", "El Talismán") y `<h3>` al apodo del jugador líder.

---

### UX-06: Falta de captura de errores en consultas, estados vacíos desatendidos y componente `Skeleton` inerte
- **Severidad**: Alta
- **Ubicación**:
  - `src/pages/awards.astro:17-27, 57-61`
  - `src/pages/admin/players/index.astro:9-16, 144`
  - `src/pages/admin/matches/index.astro:10-21, 156`
  - `src/pages/teams-builder.astro:330`
  - `src/components/features/ux/Skeleton.astro:1-69`
- **Impacto**: Degrada la robustez percibida del sistema, dejando al usuario a oscuras ante caídas de servicio o consultas vacías.
- **Propuesta Técnica**:
  1. Extraer `{ data, error }` en todas las páginas admin y en `awards.astro`. Si `error` es verdadero, mostrar `<ErrorRetry message="..." />`.
  2. En `awards.astro`, si `potm.length === 0 && !titleRace && !veteran`, renderizar:
     ```astro
     <EmptyState
       icon="material-symbols:workspace-premium"
       title="Sin reconocimientos activos"
       description="Aún no hay suficientes partidos disputados este mes para calcular los premios de la temporada."
     />
     ```
  3. En `teams-builder.astro:330`, sustituir `alert(...)` por una alerta flotante accesible tipo `<div class="toast toast-top toast-center"><div class="alert alert-warning">...</div></div>`.

---

### UX-07: Bypass de Astro ClientRouter mediante `window.location.href`, anulando feedback de carga
- **Severidad**: Media
- **Ubicación**:
  - `src/pages/ranking.astro:327`
  - `src/pages/matches.astro:308`
  - `src/pages/fields.astro:186`
  - `src/pages/players/index.astro:154`
  - `src/pages/versus.astro:352`
- **Impacto**: Causa parpadeos de recarga completa en cada cambio de filtro y deshabilita la barra de progreso de navegación `NavigationProgressBar.astro`.
- **Propuesta Técnica**:
  Actualizar los scripts de filtrado para importar y utilizar el método `navigate` de Astro Transitions:
  ```typescript
  import { navigate } from "astro:transitions/client";
  // En lugar de: window.location.href = url.toString();
  navigate(url.pathname + url.search);
  ```

---

### UX-08: Tablas implementadas con `div` sin roles ARIA, desbordamiento sin foco por teclado e información transmitida únicamente por color
- **Severidad**: Media
- **Ubicación**:
  - `src/components/shared/TableWrapper.astro:9-13`
  - `src/pages/admin/players/index.astro:43-140`
  - `src/pages/players/[id].astro:898-952`
  - `src/components/ranking/StandingsTable.astro:160-168`
  - `src/components/features/stats/RivalryTimeline.astro:20-22`
- **Impacto**: Los usuarios de teclado no pueden desplazar tablas anchas horizontalmente en pantallas pequeñas; los usuarios con daltonismo no pueden diferenciar victorias de derrotas en los gráficos de puntos.
- **Propuesta Técnica**:
  1. En `TableWrapper.astro:9-13`:
     ```astro
     <div
       tabindex="0"
       role="region"
       aria-label="Tabla de datos desplazable"
       class={`bg-base-100 border-base-200 overflow-x-auto rounded-xl border shadow-md focus-visible:ring-2 focus-visible:ring-primary ${className}`}
     >
       <slot />
     </div>
     ```
  2. En `StandingsTable.astro:164` y `RivalryTimeline.astro:21`, incorporar dentro de cada punto la letra correspondiente en tipografía minúscula o un atributo `title` y `aria-label`:
     ```astro
     <span
       class:list={["inline-flex h-3 w-3 items-center justify-center rounded-full text-[9px] font-black leading-none", getFormColor(res)]}
       title={res === "W" ? "Victoria" : res === "D" ? "Empate" : "Derrota"}
       aria-label={res === "W" ? "Victoria" : res === "D" ? "Empate" : "Derrota"}
     >
       {res}
     </span>
     ```

---

### UX-09: Colores hardcodeados en UI general, fallo de contraste en modo oscuro y dependencia muerta
- **Severidad**: Media
- **Ubicación**:
  - `src/pages/teams.astro:171, 194`
  - `src/pages/admin/matches/index.astro:115`
  - `src/pages/admin/players/index.astro:79, 88, 97`
  - `package.json:22`
- **Impacto**: Inconsistencia visual con el tema activo, deslumbramiento en tema oscuro y bundle innecesario por fuentes no utilizadas.
- **Propuesta Técnica**:
  1. En `teams.astro:171`, utilizar tokens de tema:
     ```astro
     <div class="card group overflow-hidden rounded-xl border border-base-300 bg-base-100 shadow-md">
     ```
  2. En `admin/matches/index.astro:115`, reemplazar `text-slate-700` por `text-base-content/80` o un badge semántico contrastado en ambos temas.
  3. En `admin/players/index.astro:79, 88, 97`, reemplazar `text-blue-500`, `text-green-500`, `text-purple-500` por `text-info`, `text-success`, `text-secondary`.
  4. Desinstalar `@fontsource/poppins` de `package.json`.

---

### UX-10: Animación infinita sin `motion-reduce`, labels `sr-only` en login, roles ARIA de menú indebidos y capas redundantes de tema
- **Severidad**: Baja
- **Ubicación**:
  - `src/pages/hall-of-fame.astro:401, 477`
  - `src/pages/login.astro:65, 90`
  - `src/components/features/ux/Pagination.astro:25, 45`
  - `src/components/shared/Header.astro:79, 105, 221-235`
  - `src/styles/global.css:16-22`
  - `src/layouts/Main.astro:49, 110, 142`
- **Impacto**: Pequeños detalles de refinamiento de experiencia, accesibilidad cognitiva y limpieza arquitectónica.
- **Propuesta Técnica**:
  1. En `hall-of-fame.astro:401`, agregar `motion-reduce:animate-none`.
  2. En `Pagination.astro:25`, envolver en `<nav aria-label="Paginación">` y en la línea 45 agregar `aria-current={page === currentPage ? "page" : undefined}`.
  3. En `Header.astro:79, 105`, remover `role="menu"` y `role="menubar"`; dejar listas semánticas nativas `<nav>` y `<ul>` que soportan naturalmente navegación web de hipervínculos.
  4. En `Header.astro:221`, simplificar el formulario de cierre de sesión para que el `<form>` no tenga clase `btn`.
  5. En `global.css:16-22`, retirar `scrollbar-width: none` o limitarlo exclusivamente a contenedores horizontales de chips.
  6. En `Main.astro`, eliminar la importación de `theme-change` y consolidar la gestión de tema exclusivamente mediante la directiva CSS de DaisyUI 5 `@plugin "daisyui" { themes: light --default, dark --prefersdark; }` y su control `.theme-controller`.

---

## 5. Caveats (Advertencias y Límites del Alcance)

1. **Modalidad Read-Only**: La presente investigación no realizó modificaciones sobre el repositorio de código, archivos de configuración ni bases de datos. Las propuestas técnicas se encuentran listas para ser implementadas en una fase posterior.
2. **Evaluación de Contraste Dinámico en Gráficos Canvas**: Los componentes basados en Chart.js (`FormGraph.astro`, `ProgressionChart.astro`, `month-chart`) dependen de utilidades en tiempo de ejecución (`chartTheme.ts`) que leen colores computados del DOM. La legibilidad de los colores de Chart.js fue verificada estáticamente según sus funciones probe, pero se sugiere validar visualmente tras aplicar cambios de tema.
3. **Comportamiento en Dispositivos Físicos Específicos**: Las dimensiones táctiles se relevaron sobre las clases y métricas CSS declaradas (`px`, `rem`, `size`). El comportamiento exacto de haptic feedback y gestos táctiles depende del hardware del usuario final.

---

## 6. Conclusión (Conclusion)

SGSC posee una base arquitectónica visual moderna, con buen aprovechamiento de componentes atómicos de UI (`Title`, `Alert`, `EmptyState`, `ErrorRetry`) y una sólida integración inicial de Tailwind CSS 4 y DaisyUI 5. Sin embargo, la auditoría reveló **10 hallazgos estructurados** (2 Críticos, 4 Altos, 3 Medios, 1 Bajo):
- **Accesibilidad**: Es imperativo corregir de inmediato el indicador global de foco en `accessibility.css` (anulado por una variable legacy de DaisyUI 4) y dotar de nombres accesibles y foco visible a los más de 90 radio buttons y selectores del panel de administración.
- **Móvil / Touch**: La carga y edición de partidos presenta dificultades ergonómicas por objetivos táctiles de 16px a 24px que deben elevarse al estándar de 44px.
- **Tokens y Estados**: La unificación de tokens semánticos eliminará los saltos de brillo indeseados en modo oscuro, y la adopción de `navigate` de Astro reemplazará recargas bruscas por transiciones SPA fluidas con barras de carga activas.

---

## 7. Método de Verificación Independiente (Verification Method)

Para validar de forma independiente cada uno de los puntos expuestos:

1. **Comprobar la Invalidez de la Variable de Foco**:
   - Inspeccionar `src/styles/accessibility.css:7` mediante:
     ```bash
     grep -rn "\-\-p" src/
     ```
     Se comprobará que `--p` solo figura en dicha regla y no está declarada en ningún tema.
2. **Inspección de Touch Targets y Atributos de Accesibilidad**:
   - Abrir `src/pages/admin/matches/create.astro` en las líneas 294-323 y verificar la ausencia de atributos `aria-label` en los inputs `<input type="radio" ...>`.
   - Inspeccionar el tamaño declarado en `src/pages/teams-builder.astro:81, 94` (`btn-xs` = 24px).
3. **Inspección de Contraste en Modo Oscuro**:
   - Abrir `src/pages/admin/matches/index.astro:115` y comprobar el uso de `text-slate-700` (`#334155`) en conjunción con el tema oscuro `#1d232a` mediante cualquier herramienta de cálculo de contraste WCAG (ratio 1.34:1).
4. **Validación de Build y Tests del Proyecto**:
   - Ejecutar en consola:
     ```bash
     npm run build
     npm run test:run
     ```
     Para garantizar que no existan errores de tipado o compilación previos en el estado actual del repositorio.
