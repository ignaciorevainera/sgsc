# Track: Registro de Cambios y Auditoría con Timeline DaisyUI

## Overview
Implementación integral de auditoría y registro de cambios (changelog) para administradores en el panel de control. Registro automático mediante triggers PostgreSQL/Supabase en `players`, `matches`, `match_players` y `fields` con diffs de valores anteriores y nuevos, presentado mediante el componente `timeline` de DaisyUI en `/admin/audit` y widget resumen en `/admin/index.astro`.

## References
- [Specification](./spec.md)
- [Implementation Plan](./plan.md)
- [Metadata](./metadata.json)

## Linked GitHub Issues
- [#16: feat(admin): auditoria y registro de cambios con timeline DaisyUI](https://github.com/ignaciorevainera/sgsc/issues/16)
