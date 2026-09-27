-- Migration: Revoke anonymous access to create_complete_match (SEC-01)
-- Date: 2026-09-27

-- 1. Revocar permisos de ejecución a PUBLIC y anon
REVOKE EXECUTE ON FUNCTION public.create_complete_match(date, uuid, text, uuid[], uuid[]) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.create_complete_match(date, uuid, text, uuid[], uuid[]) FROM anon;

-- 2. Otorgar permisos exclusivamente a usuarios autenticados y al service_role
GRANT EXECUTE ON FUNCTION public.create_complete_match(date, uuid, text, uuid[], uuid[]) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_complete_match(date, uuid, text, uuid[], uuid[]) TO service_role;

-- 3. Redefinir la función asegurando chequeo de autenticación en el cuerpo
CREATE OR REPLACE FUNCTION public.create_complete_match(
  p_date date,
  p_field_id uuid,
  p_result text,
  p_light_players uuid[],
  p_dark_players uuid[]
) RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  new_match_id uuid;
  player_id uuid;
BEGIN
  -- Validar que el usuario que invoca esté autenticado
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Acceso denegado: se requiere autenticación.' USING ERRCODE = '42501';
  END IF;

  -- Insertar el partido
  INSERT INTO matches (date, field_id, result)
  VALUES (p_date, p_field_id, p_result)
  RETURNING id INTO new_match_id;

  -- Insertar jugadores del equipo CLARO
  IF array_length(p_light_players, 1) > 0 THEN
    FOREACH player_id IN ARRAY p_light_players
    LOOP
      INSERT INTO match_players (match_id, player_id, team)
      VALUES (new_match_id, player_id, 'light');
    END LOOP;
  END IF;

  -- Insertar jugadores del equipo OSCURO
  IF array_length(p_dark_players, 1) > 0 THEN
    FOREACH player_id IN ARRAY p_dark_players
    LOOP
      INSERT INTO match_players (match_id, player_id, team)
      VALUES (new_match_id, player_id, 'dark');
    END LOOP;
  END IF;

  RETURN new_match_id;
END;
$$;
