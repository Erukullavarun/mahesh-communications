-- Execute on the Mahesh Communications project only, after schema.sql.
-- The Edge Function uses Supabase's private server DB URL but drops to this
-- non-login role for each transaction; public API roles never see the tables.
BEGIN;
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='mahesh_api') THEN CREATE ROLE mahesh_api NOLOGIN NOINHERIT; END IF; END $$;
GRANT mahesh_api TO postgres;
GRANT USAGE ON SCHEMA mahesh TO mahesh_api;
GRANT SELECT, INSERT, UPDATE ON mahesh.mc_users TO mahesh_api;
GRANT SELECT, INSERT, DELETE ON mahesh.mc_sessions TO mahesh_api;
GRANT SELECT, INSERT, UPDATE, DELETE ON mahesh.mc_limits TO mahesh_api;
GRANT SELECT, INSERT, UPDATE ON mahesh.mc_services,mahesh.mc_enquiries TO mahesh_api;
GRANT SELECT, INSERT ON mahesh.mc_logs,mahesh.mc_notification_reads TO mahesh_api;
GRANT USAGE, SELECT ON SEQUENCE mahesh.mc_logs_id_seq TO mahesh_api;
DO $$ DECLARE t record; BEGIN
 FOR t IN SELECT tablename FROM pg_tables WHERE schemaname='mahesh' AND tablename IN ('mc_users','mc_sessions','mc_limits','mc_services','mc_enquiries','mc_logs','mc_notification_reads') LOOP
  EXECUTE format('DROP POLICY IF EXISTS mahesh_runtime ON mahesh.%I',t.tablename);
  EXECUTE format('CREATE POLICY mahesh_runtime ON mahesh.%I TO mahesh_api USING (true) WITH CHECK (true)',t.tablename);
 END LOOP;
END $$;
COMMIT;
