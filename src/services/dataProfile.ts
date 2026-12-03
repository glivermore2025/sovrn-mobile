import * as Location from 'expo-location';

import { supabase } from '../lib/supabase';
import { getDeviceInstallId, getDeviceModulePermissions } from '../lib/permissions';
import type { ModuleKey, ModulePermission } from '../types/dataModules';

export type DataProfileModule = {
  key: ModuleKey;
  canCollect: boolean;
  canShare: boolean;
  recordCount: number | null;
  lastCollectedAt: string | null;
};

export type DataProfileOverview = {
  modules: Record<ModuleKey, DataProfileModule>;
  locationPermission: 'granted' | 'denied' | 'undetermined' | 'unavailable';
  eventsReadable: boolean;
};

const moduleKeys: ModuleKey[] = [
  'connectivity',
  'device_health',
  'location_coarse',
  'activity_rhythm',
  'demographics',
];

const eventModuleKeys: ModuleKey[] = [
  'connectivity',
  'device_health',
  'location_coarse',
  'activity_rhythm',
];

function emptyModule(key: ModuleKey, permission?: ModulePermission): DataProfileModule {
  return {
    key,
    canCollect: permission?.can_collect ?? false,
    canShare: permission?.can_sell ?? false,
    recordCount: key === 'demographics' ? null : 0,
    lastCollectedAt: null,
  };
}

export async function getDataProfileOverview(): Promise<DataProfileOverview> {
  const { data: sessionData } = await supabase.auth.getSession();
  const userId = sessionData.session?.user.id;
  const installId = getDeviceInstallId();

  const [permissions, eventSummaries, locationResult] = await Promise.all([
    userId ? getDeviceModulePermissions(userId, installId) : Promise.resolve({}),
    userId
      ? Promise.all(
          eventModuleKeys.map(async (key) => {
            const [countResult, latestResult] = await Promise.all([
              supabase
                .from('device_events')
                .select('id', { count: 'exact', head: true })
                .eq('user_id', userId)
                .eq('device_install_id', installId)
                .eq('module_key', key),
              supabase
                .from('device_events')
                .select('captured_at')
                .eq('user_id', userId)
                .eq('device_install_id', installId)
                .eq('module_key', key)
                .order('captured_at', { ascending: false })
                .limit(1),
            ]);

            return {
              key,
              count: countResult.count ?? 0,
              lastCollectedAt: latestResult.data?.[0]?.captured_at ?? null,
              readable: !countResult.error && !latestResult.error,
            };
          }),
        )
      : Promise.resolve([]),
    Location.getForegroundPermissionsAsync().catch(() => null),
  ]);

  const modules = Object.fromEntries(
    moduleKeys.map((key) => [key, emptyModule(key, permissions[key as keyof typeof permissions])]),
  ) as Record<ModuleKey, DataProfileModule>;

  for (const summary of eventSummaries) {
    modules[summary.key].recordCount = summary.count;
    modules[summary.key].lastCollectedAt = summary.lastCollectedAt;
  }

  return {
    modules,
    locationPermission: locationResult?.status ?? 'unavailable',
    eventsReadable: eventSummaries.every((summary) => summary.readable),
  };
}
