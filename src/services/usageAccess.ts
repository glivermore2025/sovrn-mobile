import { NativeModules, Platform } from 'react-native';

type NativeUsageAggregate = {
  permissionGranted: boolean;
  appsUsedCount: number;
  totalForegroundTimeMillis: number;
  windowStart: number;
  windowEnd: number;
};

type UsageStatsNativeModule = {
  isUsageAccessGranted(): Promise<boolean>;
  openUsageAccessSettings(): Promise<boolean>;
  getDailyAggregate(startTime: number, endTime: number): Promise<NativeUsageAggregate>;
};

const nativeModule = NativeModules.SovrnUsageStats as UsageStatsNativeModule | undefined;

export function isUsageAccessAvailable(): boolean {
  return Platform.OS === 'android' && Boolean(nativeModule);
}

export async function isUsageAccessGranted(): Promise<boolean> {
  if (!isUsageAccessAvailable()) return false;

  try {
    return await nativeModule!.isUsageAccessGranted();
  } catch (error) {
    console.warn('Usage access status check failed:', error);
    return false;
  }
}

export async function openUsageAccessSettings(): Promise<boolean> {
  if (!isUsageAccessAvailable()) return false;

  try {
    return await nativeModule!.openUsageAccessSettings();
  } catch (error) {
    console.warn('Unable to open Android usage access settings:', error);
    return false;
  }
}

export async function getDailyUsageAggregate(): Promise<NativeUsageAggregate | null> {
  if (!isUsageAccessAvailable()) return null;

  const now = Date.now();
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);

  try {
    return await nativeModule!.getDailyAggregate(start.getTime(), now);
  } catch (error) {
    console.warn('Usage aggregate collection failed:', error);
    return null;
  }
}
