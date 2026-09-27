CREATE INDEX IF NOT EXISTS idx_match_players_match_id ON public.match_players(match_id);
CREATE INDEX IF NOT EXISTS idx_match_players_player_id ON public.match_players(player_id);
CREATE INDEX IF NOT EXISTS idx_matches_field_id ON public.matches(field_id);
CREATE INDEX IF NOT EXISTS idx_matches_date_desc ON public.matches(date DESC);
