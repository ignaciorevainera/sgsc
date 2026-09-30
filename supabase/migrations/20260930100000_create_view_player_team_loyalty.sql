CREATE OR REPLACE VIEW public.view_player_team_loyalty WITH (security_invoker = true) AS
SELECT
  mp.team,
  p.id AS player_id,
  p.nickname,
  count(*)::int AS count
FROM public.match_players mp
JOIN public.players p ON p.id = mp.player_id
WHERE p.is_guest = false
GROUP BY mp.team, p.id, p.nickname
ORDER BY mp.team, count DESC;
