import { useQuery } from '@tanstack/react-query';

import { config } from '@/lib/config';

export interface DbRemote {
  version?: string;
  updatedAt?: string;
  trains: number;
}

/** True when the Supabase URL + anon key are set in .env. */
export const dbConfigured = !!config.supabaseUrl && !!config.supabaseAnonKey;

/** Asks Supabase (read-only tables) what it holds right now. */
async function fetchRemote(): Promise<DbRemote> {
  const headers = { apikey: config.supabaseAnonKey, Authorization: `Bearer ${config.supabaseAnonKey}` };
  const base = `${config.supabaseUrl}/rest/v1`;
  const [tt, tr] = await Promise.all([
    fetch(`${base}/timetable?id=eq.1&select=version,updated_at`, { headers }),
    fetch(`${base}/trains?select=id`, { headers }),
  ]);
  if (!tt.ok) throw new Error('timetable ' + tt.status);
  const row = ((await tt.json()) as { version: string; updated_at: string }[])[0];
  const trains = tr.ok ? ((await tr.json()) as unknown[]).length : 0;
  return { version: row?.version, updatedAt: row?.updated_at, trains };
}

export type DbState = 'offline' | 'checking' | 'unreachable' | 'connected';

/** Shared database check (Settings banner + Database screen use the same cached query). */
export function useDbStatus() {
  const q = useQuery({ queryKey: ['db-info'], queryFn: fetchRemote, enabled: dbConfigured, retry: false, refetchInterval: 60_000 });
  const state: DbState = !dbConfigured ? 'offline' : q.isPending ? 'checking' : q.isError ? 'unreachable' : 'connected';
  return { ...q, state };
}
