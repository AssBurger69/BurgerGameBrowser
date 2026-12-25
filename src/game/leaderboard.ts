import { supabase } from './supabase';

export interface LeaderboardEntry {
  vk_id: number;
  first_name: string | null;
  last_name: string | null;
  photo_url: string | null;
  wins: number;
}

export async function upsertLeaderboard(entry: {
  vkId: number;
  firstName?: string;
  lastName?: string;
  photoUrl?: string;
  wins: number;
}): Promise<void> {
  const { error } = await supabase.from('leaderboard').upsert({
    vk_id: entry.vkId,
    first_name: entry.firstName ?? null,
    last_name: entry.lastName ?? null,
    photo_url: entry.photoUrl ?? null,
    wins: entry.wins,
    updated_at: new Date().toISOString(),
  });
  if (error) throw new Error(error.message);
}

export async function getLeaderboard(): Promise<LeaderboardEntry[]> {
  const { data, error } = await supabase
    .from('leaderboard')
    .select('*')
    .order('wins', { ascending: false })
    .limit(50);
  if (error) throw new Error(error.message);
  return data ?? [];
}