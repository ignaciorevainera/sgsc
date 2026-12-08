# Specification: Correcciones de UI/UX — Foco en Inputs e Ícono en Modo Oscuro

## 1. Overview
Este track resuelve las dos issues abiertas en el repositorio:
- **Issue #36 (`fix(ui): quitar outline rectangular en campos input al enfocar`)**: Eliminar el `outline` rectangular por defecto/accesibilidad que sobresale en campos `input` dentro de contenedores redondeados (como el buscador global y el login de Acceso Admin), reemplazándolo por un indicador de foco consistente con la forma redondeada.
- **Issue #37 (`fix(ui): corregir ícono de iOS en modo oscuro para mantener la pelota en blanco`)**: Corregir los assets y configuración de íconos para que en modo oscuro (tanto en iOS como en navegadores que usan `favicon.svg`) la pelota mantenga su relleno blanco y el contraste esperado.

## 2. Functional Requirements
- **FR-1 (Foco en inputs - #36):**
  - Los campos `<input>` (incluyendo `.input`, `.select`, `.textarea`, el buscador global y los inputs de `/login`) no deben mostrar un `outline` rectangular que desentone con su borde redondeado al recibir foco (`:focus` / `:focus-visible`).
  - Al enfocar un input, el contenedor (`.input:focus-within` o equivalente) debe mostrar un indicador de foco accesible y visible usando `var(--color-primary)` (borde/anillo redondeado coherente con el componente).
- **FR-2 (Ícono en modo oscuro - #37):**
  - El ícono para iOS (`public/apple-touch-icon.png` y sus referencias en el layout) debe garantizar que la pelota permanezca blanca y con contraste adecuado en modo oscuro y claro.
  - `public/favicon.svg` no debe invertir el color blanco de la pelota a negro en `prefers-color-scheme: dark`.

## 3. Non-Functional Requirements
- **Accesibilidad:** Mantener cumplimiento WCAG de indicador de foco visible para navegación por teclado (`:focus-visible` / `:focus-within`).
- **Compatibilidad de estilos:** Respetar Tailwind CSS 4 + DaisyUI 5 y tokens semánticos (`var(--color-primary)`).
- **Compatibilidad ClientRouter:** Sin regresiones en transiciones de Astro.

## 4. Acceptance Criteria
- [ ] Al enfocar el buscador global o los inputs de `/login` con teclado o puntero, no aparece un `outline` rectangular desalineado.
- [ ] El indicador de foco sigue siendo claramente visible (color `primary` y forma redondeada acorde al input).
- [ ] En modo oscuro, la pelota en `favicon.svg` y en `apple-touch-icon.png` se mantiene blanca sin pérdida de contraste.
- [ ] En modo claro, los íconos conservan su apariencia y contraste correctos.
- [ ] Suite de tests existente y nuevos checks/tests pasan sin regresiones (`npm run test:run` y `npm run build`).

## 5. Out of Scope
- Rediseño general de formularios o barra de navegación.
- Cambios en la paleta de colores de DaisyUI o en los íconos de contenido (`material-symbols`).
