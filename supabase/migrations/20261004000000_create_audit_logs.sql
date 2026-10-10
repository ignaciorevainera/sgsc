-- Migration: Create audit_logs table, trigger function, triggers, and RLS policies

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  user_email text NULL,
  table_name text NOT NULL,
  record_id text NOT NULL,
  parent_entity_type text NULL,
  parent_entity_id text NULL,
  action text NOT NULL CHECK (action IN ('INSERT', 'UPDATE', 'DELETE')),
  old_data jsonb NULL,
  new_data jsonb NULL,
  changed_fields text[] NULL
);

-- Indexes for efficient queries and filtering
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON public.audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_table_name ON public.audit_logs(table_name);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON public.audit_logs(action);
CREATE INDEX IF NOT EXISTS idx_audit_logs_record_id ON public.audit_logs(record_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_parent ON public.audit_logs(parent_entity_type, parent_entity_id);

-- Trigger Function
CREATE OR REPLACE FUNCTION public.process_audit_log()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid;
  v_user_email text;
  v_old_json jsonb := NULL;
  v_new_json jsonb := NULL;
  v_changed_fields text[] := NULL;
  v_record_id text;
  v_parent_entity_type text := NULL;
  v_parent_entity_id text := NULL;
BEGIN
  v_user_id := auth.uid();
  v_user_email := auth.jwt() ->> 'email';

  IF TG_OP = 'INSERT' THEN
    v_new_json := to_jsonb(NEW);
    v_record_id := NEW.id::text;
    IF TG_TABLE_NAME = 'match_players' THEN
      v_parent_entity_type := 'matches';
      v_parent_entity_id := NEW.match_id::text;
    END IF;
  ELSIF TG_OP = 'UPDATE' THEN
    v_old_json := to_jsonb(OLD);
    v_new_json := to_jsonb(NEW);
    v_record_id := NEW.id::text;
    IF TG_TABLE_NAME = 'match_players' THEN
      v_parent_entity_type := 'matches';
      v_parent_entity_id := NEW.match_id::text;
    END IF;

    SELECT coalesce(array_agg(t.key), ARRAY[]::text[])
    INTO v_changed_fields
    FROM (
      SELECT key FROM jsonb_each(v_new_json)
      INTERSECT
      SELECT key FROM jsonb_each(v_old_json)
      WHERE (v_new_json->key) IS DISTINCT FROM (v_old_json->key)
    ) t;

  ELSIF TG_OP = 'DELETE' THEN
    v_old_json := to_jsonb(OLD);
    v_record_id := OLD.id::text;
    IF TG_TABLE_NAME = 'match_players' THEN
      v_parent_entity_type := 'matches';
      v_parent_entity_id := OLD.match_id::text;
    END IF;
  END IF;

  INSERT INTO public.audit_logs (
    user_id,
    user_email,
    table_name,
    record_id,
    parent_entity_type,
    parent_entity_id,
    action,
    old_data,
    new_data,
    changed_fields
  ) VALUES (
    v_user_id,
    v_user_email,
    TG_TABLE_NAME,
    v_record_id,
    v_parent_entity_type,
    v_parent_entity_id,
    TG_OP,
    v_old_json,
    v_new_json,
    v_changed_fields
  );

  RETURN NULL;
END;
$$;

-- Table Triggers
DROP TRIGGER IF EXISTS trg_audit_players ON public.players;
CREATE TRIGGER trg_audit_players
AFTER INSERT OR UPDATE OR DELETE ON public.players
FOR EACH ROW EXECUTE FUNCTION public.process_audit_log();

DROP TRIGGER IF EXISTS trg_audit_matches ON public.matches;
CREATE TRIGGER trg_audit_matches
AFTER INSERT OR UPDATE OR DELETE ON public.matches
FOR EACH ROW EXECUTE FUNCTION public.process_audit_log();

DROP TRIGGER IF EXISTS trg_audit_match_players ON public.match_players;
CREATE TRIGGER trg_audit_match_players
AFTER INSERT OR UPDATE OR DELETE ON public.match_players
FOR EACH ROW EXECUTE FUNCTION public.process_audit_log();

DROP TRIGGER IF EXISTS trg_audit_fields ON public.fields;
CREATE TRIGGER trg_audit_fields
AFTER INSERT OR UPDATE OR DELETE ON public.fields
FOR EACH ROW EXECUTE FUNCTION public.process_audit_log();

-- RLS Configuration
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Solo admins pueden ver audit_logs" ON public.audit_logs;
CREATE POLICY "Solo admins pueden ver audit_logs" ON public.audit_logs
  FOR SELECT
  TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
