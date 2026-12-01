-- Migration 002: Single-user RLS hardening (Option ข - anon key without Login)
-- Safe to run multiple times (idempotent)
-- Note: Without Supabase Auth, anyone with the public anon key & project URL can still
-- access rows where user_id IS NULL. This policy restricts access to anon + user_id IS NULL
-- and blocks access to any authenticated user-owned rows (user_id IS NOT NULL).

DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'exercises',
    'plan_days',
    'planned_exercises',
    'workout_sessions',
    'session_exercises',
    'workout_sets',
    'body_measurements'
  ]
  LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY;', t);

    -- Remove common permissive default policies if present
    EXECUTE format('DROP POLICY IF EXISTS "Enable all access for all users" ON %I;', t);
    EXECUTE format('DROP POLICY IF EXISTS "Allow all" ON %I;', t);
    EXECUTE format('DROP POLICY IF EXISTS "single_user_anon_select" ON %I;', t);
    EXECUTE format('DROP POLICY IF EXISTS "single_user_anon_insert" ON %I;', t);
    EXECUTE format('DROP POLICY IF EXISTS "single_user_anon_update" ON %I;', t);
    EXECUTE format('DROP POLICY IF EXISTS "single_user_anon_delete" ON %I;', t);

    EXECUTE format('CREATE POLICY "single_user_anon_select" ON %I FOR SELECT TO anon USING (user_id IS NULL);', t);
    EXECUTE format('CREATE POLICY "single_user_anon_insert" ON %I FOR INSERT TO anon WITH CHECK (user_id IS NULL);', t);
    EXECUTE format('CREATE POLICY "single_user_anon_update" ON %I FOR UPDATE TO anon USING (user_id IS NULL) WITH CHECK (user_id IS NULL);', t);
    EXECUTE format('CREATE POLICY "single_user_anon_delete" ON %I FOR DELETE TO anon USING (user_id IS NULL);', t);
  END LOOP;
END $$;
