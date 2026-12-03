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

  const [permissions, eventResult, locationResult] = await Promise.all([
    userId ? getDeviceModulePermissions(userId, installId) : Promise.resolve({}),
    userId
      ? supabase
          .from('device_events')
          .select('module_key, captured_at')
          .eq('user_id', userId)
          .eq('device_install_id', installId)
          .order('captured_at', { ascending: false })
          .limit(500)
      : Promise.resolve({ data: [], error: null }),
    Location.getForegroundPermissionsAsync().catch(() => null),
  ]);

  const modules = Object.fromEntries(
    moduleKeys.map((key) => [key, emptyModule(key, permissions[key])]),
  ) as Record<ModuleKey, DataProfileModule>;

  for (const event of eventResult.data ?? []) {
    const key = event.module_key as ModuleKey;
    if (!modules[key]) continue;
    modules[key].recordCount = (modules[key].recordCount ?? 0) + 1;
    modules[key].lastCollectedAt ??= event.captured_at;
  }

  return {
    modules,
    locationPermission: locationResult?.status ?? 'unavailable',
    eventsReadable: !eventResult.error,
  };
}
