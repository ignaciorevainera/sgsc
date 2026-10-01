CREATE OR REPLACE FUNCTION public.update_complete_match(
  p_match_id uuid,
  p_date date,
  p_field_id uuid,
  p_result text,
  p_light_players uuid[],
  p_dark_players uuid[],
  p_video_url text DEFAULT NULL
) RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  player_id uuid;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Acceso denegado: se requiere autenticación.' USING ERRCODE = '42501';
  END IF;

  IF coalesce((auth.jwt() -> 'app_metadata' ->> 'role'), '') <> 'admin' THEN
    RAISE EXCEPTION 'Permiso insuficiente: solo administradores pueden editar partidos.' USING ERRCODE = '42501';
  END IF;

  UPDATE matches
  SET
    date = p_date,
    field_id = p_field_id,
    result = p_result,
    video_url = p_video_url
  WHERE id = p_match_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Partido no encontrado: %', p_match_id USING ERRCODE = 'P0002';
  END IF;

  DELETE FROM match_players WHERE match_id = p_match_id;

  IF array_length(p_light_players, 1) > 0 THEN
    FOREACH player_id IN ARRAY p_light_players LOOP
      INSERT INTO match_players (match_id, player_id, team)
      VALUES (p_match_id, player_id, 'light');
    END LOOP;
  END IF;

  IF array_length(p_dark_players, 1) > 0 THEN
    FOREACH player_id IN ARRAY p_dark_players LOOP
      INSERT INTO match_players (match_id, player_id, team)
      VALUES (p_match_id, player_id, 'dark');
    END LOOP;
  END IF;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.update_complete_match(uuid, date, uuid, text, uuid[], uuid[], text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.update_complete_match(uuid, date, uuid, text, uuid[], uuid[], text) TO authenticated, service_role;
