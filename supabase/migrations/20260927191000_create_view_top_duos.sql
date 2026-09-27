create or replace view view_top_duos
with (security_invoker = true) as
with duos as (
  select
    a.player_id as player1_id,
    p1.nickname as player1_nickname,
    b.player_id as player2_id,
    p2.nickname as player2_nickname,
    count(*)::integer as matches_played,
    count(*) filter (where m.result = a.team and m.result <> 'draw')::integer as wins
  from match_players a
  join match_players b
    on b.match_id = a.match_id
    and b.team = a.team
    and a.player_id < b.player_id
  join matches m on m.id = a.match_id
  join players p1 on p1.id = a.player_id
  join players p2 on p2.id = b.player_id
  where p1.is_guest = false and p2.is_guest = false
  group by a.player_id, p1.nickname, b.player_id, p2.nickname
  having count(*) >= 3
)
select
  player1_id,
  player1_nickname,
  player2_id,
  player2_nickname,
  (player1_nickname || ' & ' || player2_nickname) as duo_nickname,
  matches_played,
  wins,
  round((wins::numeric / matches_played::numeric) * 100)::integer as win_rate
from duos
order by win_rate desc, matches_played desc;

grant select on view_top_duos to anon, authenticated;
