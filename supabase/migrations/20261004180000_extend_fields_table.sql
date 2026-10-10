-- Migration: extend_fields_table
-- Description: Agrega columnas address, surface, phone y google_maps_url a la tabla fields

ALTER TABLE public.fields
  ADD COLUMN IF NOT EXISTS address TEXT,
  ADD COLUMN IF NOT EXISTS surface TEXT,
  ADD COLUMN IF NOT EXISTS phone TEXT,
  ADD COLUMN IF NOT EXISTS google_maps_url TEXT;

-- Constraint para validar valores permitidos de superficie (si no es null)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'fields_surface_check'
  ) THEN
    ALTER TABLE public.fields
      ADD CONSTRAINT fields_surface_check
      CHECK (surface IS NULL OR surface IN ('sintetico', 'cesped_natural', 'parquet', 'cemento', 'otro'));
  END IF;
END $$;
