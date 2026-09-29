UPDATE auth.users
SET raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role": "admin"}'::jsonb
WHERE email = 'ignacio.revainera@hotmail.com';

DROP POLICY IF EXISTS "Admins pueden modificar players" ON public.players;
DROP POLICY IF EXISTS "Permitir crear jugadores a admins" ON public.players;
DROP POLICY IF EXISTS "Permitir editar jugadores a admins" ON public.players;

CREATE POLICY "Solo admins pueden modificar players" ON public.players
  FOR ALL
  TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

DROP POLICY IF EXISTS "Admins pueden modificar matches" ON public.matches;

CREATE POLICY "Solo admins pueden modificar matches" ON public.matches
  FOR ALL
  TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

DROP POLICY IF EXISTS "Admins pueden modificar match_players" ON public.match_players;
DROP POLICY IF EXISTS "Solo admins pueden modificar match_players" ON public.match_players;

CREATE POLICY "Solo admins pueden modificar match_players" ON public.match_players
  FOR ALL
  TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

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
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Acceso denegado: se requiere autenticación.' USING ERRCODE = '42501';
  END IF;

  IF coalesce((auth.jwt() -> 'app_metadata' ->> 'role'), '') <> 'admin' THEN
    RAISE EXCEPTION 'Permiso insuficiente: solo administradores pueden registrar partidos.' USING ERRCODE = '42501';
  END IF;

  INSERT INTO matches (date, field_id, result)
  VALUES (p_date, p_field_id, p_result)
  RETURNING id INTO new_match_id;

  IF array_length(p_light_players, 1) > 0 THEN
    FOREACH player_id IN ARRAY p_light_players LOOP
      INSERT INTO match_players (match_id, player_id, team)
      VALUES (new_match_id, player_id, 'light');
    END LOOP;
  END IF;

  IF array_length(p_dark_players, 1) > 0 THEN
    FOREACH player_id IN ARRAY p_dark_players LOOP
      INSERT INTO match_players (match_id, player_id, team)
      VALUES (new_match_id, player_id, 'dark');
    END LOOP;
  END IF;

  RETURN new_match_id;
END;
$$;

CREATE OR REPLACE VIEW view_player_streaks
WITH (security_invoker = true) AS
WITH ordered AS (
  SELECT
    mp.player_id,
    mp.match_id,
    m.date,
    CASE
      WHEN m.result = 'draw' THEN 'D'
      WHEN mp.team = m.result THEN 'W'
      ELSE 'L'
    END AS outcome
  FROM match_players mp
  JOIN matches m ON m.id = mp.match_id
),
ranked AS (
  SELECT
    player_id,
    match_id,
    date,
    outcome,
    row_number() OVER (PARTITION BY player_id ORDER BY date, match_id) AS rn
  FROM ordered
),
islands AS (
  SELECT
    player_id,
    outcome,
    rn,
    rn - row_number() OVER (PARTITION BY player_id, outcome ORDER BY rn) AS grp
  FROM ranked
),
lengths AS (
  SELECT
    i.player_id,
    i.outcome,
    i.grp,
    count(*) AS len,
    max(i.rn) AS max_rn
  FROM islands i
  GROUP BY i.player_id, i.outcome, i.grp
)
SELECT
  p.id AS player_id,
  c.outcome AS current_streak_type,
  c.len AS current_streak_length,
  coalesce(max(CASE WHEN l.outcome = 'W' THEN l.len END), 0) AS longest_win_streak,
  coalesce(max(CASE WHEN l.outcome = 'L' THEN l.len END), 0) AS longest_loss_streak
FROM players p
LEFT JOIN lengths l ON l.player_id = p.id
LEFT JOIN LATERAL (
  SELECT outcome, len
  FROM lengths
  WHERE player_id = p.id AND max_rn = (SELECT max(rn) FROM ranked WHERE player_id = p.id)
  LIMIT 1
) c ON true
GROUP BY p.id, c.outcome, c.len;

CREATE OR REPLACE VIEW view_match_outcomes
WITH (security_invoker = true) AS
SELECT
  m.id AS match_id,
  m.date,
  m.field_id,
  m.result,
  count(mp.player_id) AS total_players,
  count(CASE WHEN mp.team = 'light' THEN 1 END) AS light_players_count,
  count(CASE WHEN mp.team = 'dark' THEN 1 END) AS dark_players_count
FROM matches m
LEFT JOIN match_players mp ON mp.match_id = m.id
GROUP BY m.id, m.date, m.field_id, m.result;
