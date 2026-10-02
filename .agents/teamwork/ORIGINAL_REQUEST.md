# Original User Request

## Initial Request — 2026-09-25T22:42:33Z

Auditoría integral del proyecto SGSC para relevar brechas de seguridad (Supabase, Auth, RLS, middleware), oportunidades de reutilización y eliminación de código duplicado, optimizaciones de rendimiento y mejoras de UX/UI, consolidando los hallazgos en un informe priorizado con recomendaciones concretas de implementación sin modificar código en esta fase.

Working directory: e:\Dev\proyectos\sgsc
Integrity mode: development

## Requirements

### R1. Auditoría de Seguridad y Control de Acceso
Revisar la configuración de Supabase SSR (`@supabase/ssr`), directiva de consultas, validación de variables de entorno, políticas RLS en Postgres, middleware de rutas protegidas (`/admin/*`) y protecciones CSRF en endpoints para identificar cualquier vector de exposición o falla de autorización.

### R2. Reutilización de Código y Detección de Duplicados
Escanear componentes Astro, utilidades TypeScript y consultas a base de datos para detectar lógica redundante, componentes UI duplicados o susceptibles de unificación (`ui/`, `features/`, `sections/`), y patrones no estandarizados.

### R3. Rendimiento y Optimización
Evaluar tiempos de respuesta SSR, eficiencia de consultas SQL y vistas de Supabase (evitando `select(*)` y verificando índices necesarios), estrategias de carga de assets e impacto del bundle de dependencias.

### R4. Calidad UX/UI y Accesibilidad
Inspeccionar la consistencia en el uso de tokens semánticos de DaisyUI 5 y Tailwind CSS 4 (sin colores hardcodeados ni estilos inline), manejo de estados de carga, error y listas vacías, usabilidad y adaptabilidad en pantallas móviles, y cumplimiento básico de accesibilidad (WCAG/a11y).

### R5. Informe Consolidado y Hoja de Ruta Priorizada
Generar el archivo `AUDIT_REPORT.md` en la raíz del proyecto estructurando los hallazgos en:
- Resumen ejecutivo.
- Matriz de hallazgos clasificados por categoría y severidad (Crítica, Alta, Media, Baja).
- Ficha de cada hallazgo con archivo, líneas afectadas, impacto y propuesta técnica de implementación.
- Plan de acción sugerido por etapas para guiar las implementaciones posteriores.

## Acceptance Criteria

### Integridad y Restricciones
- [ ] No se realizan modificaciones ni commits sobre el código fuente existente en esta fase (únicamente se crea el entregable `AUDIT_REPORT.md`).
- [ ] No se realizan mutaciones destructivas en bases de datos externas ni en entornos de producción.

### Calidad y Rigor de los Hallazgos
- [ ] Cada hallazgo cuenta con rutas relativas de archivo y números de línea verificados y existentes en el repositorio.
- [ ] Las observaciones de seguridad detallan el riesgo específico y la mitigación recomendada.
- [ ] Las oportunidades de duplicación/reutilización señalan explícitamente qué componentes o funciones deben fusionarse o abstraerse.
- [ ] Las recomendaciones de UX/UI respetan el sistema de diseño del proyecto (`DESIGN.md`, tokens DaisyUI 5 y Tailwind CSS 4).
- [ ] El informe final incluye una matriz de priorización clara (esfuerzo vs. impacto) para ejecutar las mejoras.
