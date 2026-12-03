import { supabase } from '../lib/supabase';

export type ConnectivityQuality = {
  observation_days: number;
  average_uptime_pct: number | null;
  total_disconnect_count: number;
  primary_network: string | null;
  last_observed_at: string | null;
};

export async function refreshConnectivityQuality(): Promise<boolean> {
  const { error } = await supabase.rpc('refresh_my_connectivity_daily');
  if (error) {
    console.warn('refreshConnectivityQuality error:', error.message);
    return false;
  }
  return true;
}

export async function getConnectivityQuality(): Promise<ConnectivityQuality | null> {
  const { data, error } = await supabase.rpc('get_my_connectivity_quality', {
    p_days: 7,
  });

  if (error) {
    console.warn('getConnectivityQuality error:', error.message);
    return null;
  }

  const row = Array.isArray(data) ? data[0] : data;
  if (!row || Number(row.observation_days ?? 0) === 0) return null;

  return {
    observation_days: Number(row.observation_days),
    average_uptime_pct:
      row.average_uptime_pct == null ? null : Number(row.average_uptime_pct),
    total_disconnect_count: Number(row.total_disconnect_count ?? 0),
    primary_network: row.primary_network ?? null,
    last_observed_at: row.last_observed_at ?? null,
  };
}
