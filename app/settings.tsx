import { View, Text, Switch, StyleSheet, TouchableOpacity, Alert, ScrollView, AppState, Platform } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useEffect, useState, useCallback, type ComponentProps } from 'react';
import { colors, spacing, radius, font } from '../src/theme';
import { getDeviceInstallId } from '../src/lib/permissions';
import { getSessionUserId } from '../src/services/syncService';
import { supabase } from '../src/lib/supabase';
import type { ModuleKey } from '../src/types/dataModules';
import {
  isUsageAccessAvailable,
  isUsageAccessGranted,
  openUsageAccessSettings,
} from '../src/services/usageAccess';

type ModulePermissionDraft = {
  can_collect: boolean;
  can_sell: boolean;
};

const MODULE_DESCRIPTIONS: Record<ModuleKey, { title: string; desc: string; icon: ComponentProps<typeof MaterialCommunityIcons>['name'] }> = {
  connectivity: {
    title: 'Network activity',
    desc: 'Network type, connection status, and carrier information.',
    icon: 'wifi',
  },
  device_health: {
    title: 'Device health',
    desc: 'Battery level, OS version, device model, memory, and screen size.',
    icon: 'cellphone-cog',
  },
  location_coarse: {
    title: 'City-level location',
    desc: 'City, region, and country. Never a precise street address.',
    icon: 'map-marker-radius-outline',
  },
  activity_rhythm: {
    title: 'Usage patterns',
    desc: 'App counts and total daily foreground time.',
    icon: 'chart-timeline-variant',
  },
  demographics: {
    title: 'Demographics',
    desc: 'Age, industry, region, and household information for matching.',
    icon: 'account-details-outline',
  },
};

export default function SettingsScreen() {
  const [modules, setModules] = useState<Record<ModuleKey, ModulePermissionDraft>>({
    connectivity: { can_collect: false, can_sell: false },
    device_health: { can_collect: false, can_sell: false },
    activity_rhythm: { can_collect: false, can_sell: false },
    demographics: { can_collect: false, can_sell: false },
    location_coarse: { can_collect: false, can_sell: false },
  });
  const [moduleSaving, setModuleSaving] = useState(false);
  const [usageAccessGranted, setUsageAccessGranted] = useState(false);
  const usageAccessAvailable = Platform.OS === 'android' && isUsageAccessAvailable();

  const refreshUsageAccess = useCallback(async () => {
    setUsageAccessGranted(await isUsageAccessGranted());
  }, []);

  useEffect(() => {
    if (!usageAccessAvailable) return;

    void refreshUsageAccess();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refreshUsageAccess();
    });
    return () => subscription.remove();
  }, [refreshUsageAccess, usageAccessAvailable]);

  useEffect(() => {
    const loadModulePermissions = async () => {
      try {
        const userId = await getSessionUserId();
        const deviceInstallId = getDeviceInstallId();
        if (!userId) return;

        const { data } = await supabase
          .from('user_module_permissions')
          .select('module_key, can_collect, can_sell')
          .eq('user_id', userId)
          .eq('device_install_id', deviceInstallId);

        if (!data) return;

        setModules((previous) => {
          const next = { ...previous };
          for (const row of data) {
            const key = row.module_key as ModuleKey;
            if (key in next) {
              next[key] = { can_collect: row.can_collect, can_sell: row.can_sell };
            }
          }
          return next;
        });
      } catch (error) {
        console.warn('Failed to load module permissions:', error);
      }
    };

    void loadModulePermissions();
  }, []);

  const handleModuleCollectToggle = useCallback((moduleKey: ModuleKey, value: boolean) => {
    setModules((previous) => ({
      ...previous,
      [moduleKey]: {
        ...previous[moduleKey],
        can_collect: value,
        can_sell: value ? previous[moduleKey].can_sell : false,
      },
    }));
  }, []);

  const handleModuleSellToggle = useCallback((moduleKey: ModuleKey, value: boolean) => {
    setModules((previous) => ({
      ...previous,
      [moduleKey]: {
        ...previous[moduleKey],
        can_sell: previous[moduleKey].can_collect ? value : false,
      },
    }));
  }, []);

  async function handleSaveModules() {
    setModuleSaving(true);
    try {
      const userId = await getSessionUserId();
      const deviceInstallId = getDeviceInstallId();
      if (!userId) {
        Alert.alert('Sign in required', 'Sign in before updating module settings.');
        return;
      }

      const updates = Object.entries(modules).map(([moduleKey, permissions]) => ({
        user_id: userId,
        device_install_id: deviceInstallId,
        module_key: moduleKey,
        can_collect: permissions.can_collect,
        can_sell: permissions.can_sell,
        consent_version: 'v1.0',
      }));

      const { error } = await supabase
        .from('user_module_permissions')
        .upsert(updates, { onConflict: 'user_id,device_install_id,module_key' });

      if (error) {
        console.warn('Save module settings error:', error.message);
        Alert.alert('Unable to save', 'Could not update module settings. Please try again.');
      } else {
        Alert.alert('Settings saved', 'Your module permissions are up to date.');
      }
    } catch (error) {
      console.warn('Unexpected module settings error:', error);
      Alert.alert('Unable to save', 'An unexpected error occurred.');
    } finally {
      setModuleSaving(false);
    }
  }

  return (
    <ScrollView style={s.scroll} contentContainerStyle={s.container} showsVerticalScrollIndicator={false}>
      <Text style={s.kicker}>Contributor controls</Text>
      <View style={s.goldRule} />
      <Text style={s.title}>Sharing controls</Text>
      <Text style={s.subtitle}>Choose what Sovrn can collect and whether buyer-safe, aggregated outputs can include it.</Text>

          <View style={s.notice}>
            <MaterialCommunityIcons name="shield-check-outline" size={21} color={colors.goldSoft} />
            <Text style={s.noticeText}>Sharing is always aggregated and de-identified. You can turn off any category at any time.</Text>
          </View>

          {Platform.OS === 'android' ? (
            <View style={s.usageCard}>
              <View style={s.usageHeader}>
                <View style={s.moduleIcon}>
                  <MaterialCommunityIcons name="chart-timeline-variant" size={20} color={colors.goldSoft} />
                </View>
                <View style={s.toggleText}>
                  <Text style={s.moduleTitle}>Android usage access</Text>
                  <Text style={s.moduleDesc}>
                    {usageAccessAvailable
                      ? usageAccessGranted
                        ? 'Granted. Sovrn can calculate today’s aggregate usage summary.'
                        : 'Required before Usage patterns can collect a daily aggregate.'
                      : 'Available after installing a Sovrn development or release build.'}
                  </Text>
                </View>
                <View style={[s.usageStatus, usageAccessGranted && s.usageStatusGranted]}>
                  <Text style={[s.usageStatusText, usageAccessGranted && s.usageStatusTextGranted]}>
                    {usageAccessGranted ? 'Granted' : 'Needed'}
                  </Text>
                </View>
              </View>
              <Text style={s.usageBody}>Sovrn calculates only app count and total foreground duration on-device. App names and package IDs are never stored or uploaded.</Text>
              <TouchableOpacity
                style={[s.usageButton, !usageAccessAvailable && s.buttonDisabled]}
                disabled={!usageAccessAvailable}
                onPress={() => void openUsageAccessSettings()}
                activeOpacity={0.85}
              >
                <Text style={s.usageButtonText}>{usageAccessGranted ? 'Review usage access' : 'Enable usage access'}</Text>
                <MaterialCommunityIcons name="open-in-new" size={16} color={colors.bg} />
              </TouchableOpacity>
            </View>
          ) : null}

          <View style={s.moduleList}>
            {(Object.keys(modules) as ModuleKey[]).map((moduleKey, index) => (
              <View key={moduleKey}>
                <ModulePermissionRow
                  title={MODULE_DESCRIPTIONS[moduleKey].title}
                  description={MODULE_DESCRIPTIONS[moduleKey].desc}
                  icon={MODULE_DESCRIPTIONS[moduleKey].icon}
                  canCollect={modules[moduleKey].can_collect}
                  canSell={modules[moduleKey].can_sell}
                  onCollectToggle={(value) => handleModuleCollectToggle(moduleKey, value)}
                  onSellToggle={(value) => handleModuleSellToggle(moduleKey, value)}
                />
                {index < Object.keys(modules).length - 1 ? <View style={s.divider} /> : null}
              </View>
            ))}
          </View>

          <TouchableOpacity
            style={[s.saveBtn, moduleSaving && s.buttonDisabled]}
            onPress={handleSaveModules}
            disabled={moduleSaving}
            activeOpacity={0.85}
          >
            <Text style={s.saveBtnText}>{moduleSaving ? 'Saving controls…' : 'Save sharing controls'}</Text>
          </TouchableOpacity>

    </ScrollView>
  );
}

function ModulePermissionRow({
  title,
  description,
  icon,
  canCollect,
  canSell,
  onCollectToggle,
  onSellToggle,
}: {
  title: string;
  description: string;
  icon: ComponentProps<typeof MaterialCommunityIcons>['name'];
  canCollect: boolean;
  canSell: boolean;
  onCollectToggle: (value: boolean) => void;
  onSellToggle: (value: boolean) => void;
}) {
  return (
    <View style={s.moduleRow}>
      <View style={s.moduleHeading}>
        <View style={s.moduleIcon}>
          <MaterialCommunityIcons name={icon} size={20} color={colors.goldSoft} />
        </View>
        <View style={s.toggleText}>
          <Text style={s.moduleTitle}>{title}</Text>
          <Text style={s.moduleDesc}>{description}</Text>
        </View>
      </View>
      <View style={s.moduleControls}>
        <View style={s.moduleControl}>
          <View>
            <Text style={s.controlLabel}>Collect</Text>
            <Text style={s.controlHint}>From this device</Text>
          </View>
          <Switch value={canCollect} onValueChange={onCollectToggle} trackColor={{ true: colors.accent, false: colors.surface }} thumbColor={colors.white} />
        </View>
        <View style={s.moduleControl}>
          <View>
            <Text style={[s.controlLabel, !canCollect && s.disabledText]}>Share</Text>
            <Text style={[s.controlHint, !canCollect && s.disabledText]}>In pooled datasets</Text>
          </View>
          <Switch value={canSell && canCollect} onValueChange={onSellToggle} disabled={!canCollect} trackColor={{ true: colors.accent, false: colors.surface }} thumbColor={colors.white} />
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.bg },
  container: { padding: spacing.xl, paddingBottom: spacing.xxxxl },

  kicker: { color: colors.goldSoft, fontSize: font.xs, fontWeight: '700', letterSpacing: 1.5, textTransform: 'uppercase' },
  goldRule: { height: 2, width: 38, backgroundColor: colors.gold, marginTop: spacing.sm },
  title: { color: colors.white, fontSize: font.xxl, fontWeight: '700', marginTop: spacing.lg },
  subtitle: { color: colors.textSecondary, fontSize: font.md, lineHeight: 22, marginTop: spacing.md, marginBottom: spacing.xl },

  notice: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start', borderWidth: 1, borderColor: colors.gold, backgroundColor: colors.goldDim, borderRadius: radius.md, padding: spacing.lg, marginBottom: spacing.lg },
  noticeText: { flex: 1, color: colors.textSecondary, fontSize: font.sm, lineHeight: 19 },

  usageCard: { borderColor: colors.border, borderWidth: 1, backgroundColor: colors.bgRaised, borderRadius: radius.lg, padding: spacing.lg, marginBottom: spacing.lg },
  usageHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  usageStatus: { borderColor: colors.warning, borderWidth: 1, borderRadius: radius.full, paddingHorizontal: 8, paddingVertical: 4 },
  usageStatusGranted: { borderColor: colors.success },
  usageStatusText: { color: colors.warning, fontSize: font.xs, fontWeight: '700' },
  usageStatusTextGranted: { color: colors.success },
  usageBody: { color: colors.textSecondary, fontSize: font.sm, lineHeight: 19, marginTop: spacing.md },
  usageButton: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: spacing.sm, backgroundColor: colors.gold, borderRadius: radius.md, marginTop: spacing.lg, paddingHorizontal: spacing.lg, paddingVertical: 11 },
  usageButtonText: { color: colors.bg, fontSize: font.sm, fontWeight: '700' },

  moduleList: { borderColor: colors.border, borderWidth: 1, backgroundColor: colors.bgRaised, borderRadius: radius.lg, overflow: 'hidden', marginBottom: spacing.xl },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.separator },
  moduleRow: { padding: spacing.lg },
  moduleHeading: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' },
  moduleIcon: { width: 34, height: 34, borderRadius: radius.sm, backgroundColor: colors.goldDim, alignItems: 'center', justifyContent: 'center' },
  toggleText: { flex: 1 },
  moduleTitle: { color: colors.white, fontSize: font.md, fontWeight: '700' },
  moduleDesc: { color: colors.textTertiary, fontSize: font.sm, lineHeight: 18, marginTop: 3 },
  moduleControls: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg },
  moduleControl: { flex: 1, backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: radius.md, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  controlLabel: { color: colors.white, fontSize: font.sm, fontWeight: '700' },
  controlHint: { color: colors.textMuted, fontSize: font.xs, marginTop: 2 },
  disabledText: { color: colors.textMuted },

  saveBtn: { backgroundColor: colors.accent, borderRadius: radius.md, paddingVertical: 15, alignItems: 'center' },
  saveBtnText: { color: colors.white, fontSize: font.md, fontWeight: '700' },
  buttonDisabled: { opacity: 0.55 },
});
