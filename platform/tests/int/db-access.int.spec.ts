import { getPayload } from 'payload'
import { sql } from '@payloadcms/db-postgres'
import type { PostgresAdapter } from '@payloadcms/db-postgres'
import config from '@/payload.config'
import { describe, expect, it } from 'vitest'

describe('database access', () => {
  // Supabase serves every table in "public" over its own API. Without RLS that API skips our access rules.
  // A failure here means a new migration needs: ALTER TABLE "<name>" ENABLE ROW LEVEL SECURITY;
  it('has row level security on every table', async () => {
    const payload = await getPayload({ config: await config })
    const { drizzle } = payload.db as unknown as PostgresAdapter
    const { rows } = await drizzle.execute(sql`
      SELECT relname FROM pg_class
      WHERE relnamespace = 'public'::regnamespace AND relkind IN ('r', 'p') AND NOT relrowsecurity
      ORDER BY relname`)
    expect(rows.map((row) => row.relname)).toEqual([])
  })
})
