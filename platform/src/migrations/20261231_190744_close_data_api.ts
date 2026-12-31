import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * Closes the tables to the Supabase Data API (roles anon, authenticated, service_role).
 * The site connects as the owner of the tables, so row level security without policies does not affect it.
 * New tables: add ENABLE ROW LEVEL SECURITY to their migration, tests/int/db-access.int.spec.ts checks it.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   DO $$
   DECLARE
     item record;
   BEGIN
     FOR item IN SELECT c.relname FROM pg_class c
       WHERE c.relnamespace = 'public'::regnamespace AND c.relkind IN ('r', 'p') AND NOT c.relrowsecurity
     LOOP
       EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', item.relname);
     END LOOP;

     -- These roles exist only on Supabase: a plain Postgres (local, CI, another host) skips this part.
     FOR item IN SELECT rolname FROM pg_roles WHERE rolname IN ('anon', 'authenticated', 'service_role')
     LOOP
       EXECUTE format('REVOKE ALL ON ALL TABLES IN SCHEMA public FROM %I', item.rolname);
       EXECUTE format('REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM %I', item.rolname);
       EXECUTE format('ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM %I', item.rolname);
       EXECUTE format('ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM %I', item.rolname);
     END LOOP;
   END $$;`)
}

/** Nothing to undo: the previous code works with closed tables, and reopening them would expose customer data. */
export async function down(_args: MigrateDownArgs): Promise<void> {}
