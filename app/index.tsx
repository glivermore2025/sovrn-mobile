import React from 'react';
import { Alert, ScrollView, Text, View, StyleSheet, Pressable, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { useDataContext } from '../src/context/DataContext';
import { useAuth } from '../src/context/AuthContext';
import { colors, spacing, radius, font } from '../src/theme';
import { getConnectivityQuality, type ConnectivityQuality } from '../src/services/connectivityQuality';

export default function IndexScreen() {
  const router = useRouter();
  const {
    snapshot,
    contributing,
    syncing,
    lastSyncedAt,
    lastSyncFeedback,
    deviceId,
    deviceClaimRequired,
    refreshSnapshot,
    syncNow,
    claimCurrentDevice,
  } = useDataContext();
  const { session, initializing } = useAuth();
  const [connectivityQuality, setConnectivityQuality] = React.useState<ConnectivityQuality | null>(null);

  const loadConnectivityQuality = React.useCallback(async () => {
    const quality = await getConnectivityQuality();
    setConnectivityQuality(quality);
  }, []);

  React.useEffect(() => {
    if (session) void loadConnectivityQuality();
  }, [session, loadConnectivityQuality]);

  if (initializing || !session) return null;

  const deviceStatus = deviceClaimRequired
    ? 'Action needed'
    : deviceId
      ? 'Device linked'
      : 'No device linked';

  return (
    <ScrollView style={s.scroll} contentContainerStyle={s.container} showsVerticalScrollIndicator={false}>
      <View style={s.header}>
        <View>
          <Text style={s.kicker}>Contributor workspace</Text>
          <View style={s.goldRule} />
          <Text style={s.title}>Your data,{'\n'}on your terms.</Text>
        </View>
        <View style={s.avatar}>
          <Text style={s.avatarText}>{session.user.email?.slice(0, 1).toUpperCase() ?? 'S'}</Text>
        </View>
      </View>

      <View style={s.valueCard}>
        <View style={s.valueHeader}>
          <View>
            <Text style={s.valueLabel}>Estimated value</Text>
            <Text style={s.valueAmount}>$0.00</Text>
          </View>
          <View style={s.valueMark}>
            <MaterialCommunityIcons name="chart-line" size={22} color={colors.goldSoft} />
          </View>
        </View>
        <Text style={s.valueDescription}>Value updates as eligible data categories build up.</Text>
      </View>

      <View style={s.statusRow}>
        <StatusPill
          label={contributing ? 'Contributing' : 'Sharing paused'}
          tone={contributing ? 'success' : 'neutral'}
        />
        <StatusPill
          label={deviceStatus}
          tone={deviceClaimRequired ? 'warning' : deviceId ? 'success' : 'neutral'}
        />
      </View>

      <View style={s.qualityCard}>
        <View style={s.qualityHeader}>
          <View>
            <Text style={s.sectionKicker}>Last 7 days</Text>
            <Text style={s.qualityTitle}>Connection quality</Text>
          </View>
          <MaterialCommunityIcons name="wifi-check" size={24} color={colors.goldSoft} />
        </View>
        {connectivityQuality ? (
          <View style={s.qualityMetrics}>
            <QualityMetric
              label="Uptime"
              value={connectivityQuality.average_uptime_pct == null ? '—' : `${connectivityQuality.average_uptime_pct}%`}
            />
            <QualityMetric label="Disconnects" value={String(connectivityQuality.total_disconnect_count)} />
            <QualityMetric label="Primary" value={connectivityQuality.primary_network ?? 'Unknown'} />
          </View>
        ) : (
          <Text style={s.qualityEmpty}>Sync connectivity data to build your first quality summary.</Text>
        )}
      </View>

      {!contributing && (
        <Pressable style={s.notice} onPress={() => router.push('/settings')}>
          <MaterialCommunityIcons name="shield-check-outline" size={20} color={colors.goldSoft} />
          <View style={s.noticeText}>
            <Text style={s.noticeTitle}>Complete your sharing controls</Text>
            <Text style={s.noticeBody}>Choose what can contribute to buyer-safe datasets.</Text>
          </View>
          <MaterialCommunityIcons name="chevron-right" size={22} color={colors.textTertiary} />
        </Pressable>
      )}

      {deviceClaimRequired && (
        <View style={s.claimCard}>
          <Text style={s.kicker}>Device assignment</Text>
          <Text style={s.claimTitle}>Claim this device to continue.</Text>
          <Text style={s.claimBody}>Past data remains with the account that collected it. New data will count for this account after you claim this device.</Text>
          <TouchableOpacity
            style={s.claimButton}
            activeOpacity={0.8}
            onPress={() => {
              Alert.alert(
                'Claim this device?',
                'Future data from this device will count for this account. Past data will stay with the account that collected it.',
                [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Claim Device', onPress: () => void claimCurrentDevice() },
                ],
              );
            }}
          >
            <Text style={s.claimButtonText}>Claim device</Text>
          </TouchableOpacity>
        </View>
      )}

      <View style={s.sectionHeader}>
        <View>
          <Text style={s.sectionKicker}>Connected device</Text>
          <Text style={s.sectionTitle}>Latest snapshot</Text>
        </View>
        <Pressable onPress={refreshSnapshot} hitSlop={8}>
          <Text style={s.actionLink}>Refresh</Text>
        </Pressable>
      </View>

      <View style={s.snapshotCard}>
        {snapshot ? (
          <>
            <InfoRow icon="cellphone" label="Device" value={snapshot.modelName ?? 'Unknown'} />
            <InfoRow icon="android" label="OS version" value={snapshot.osVersion ?? 'Unknown'} />
            <InfoRow
              icon="battery-medium"
              label="Battery"
              value={snapshot.batteryLevel != null ? Math.round(snapshot.batteryLevel * 100) + '%' : 'Unknown'}
            />
            <InfoRow icon="wifi" label="Network" value={snapshot.networkType ?? 'Unknown'} last />
          </>
        ) : (
          <View style={s.emptyState}>
            <MaterialCommunityIcons name="cellphone-link" size={26} color={colors.textTertiary} />
            <Text style={s.emptyTitle}>No device snapshot yet</Text>
            <Text style={s.emptyBody}>Refresh to capture this device’s current details.</Text>
          </View>
        )}
      </View>

      <TouchableOpacity
        style={[s.syncButton, syncing && s.buttonDisabled]}
        onPress={syncNow}
        disabled={syncing}
        activeOpacity={0.85}
      >
        <MaterialCommunityIcons name={syncing ? 'progress-clock' : 'sync'} size={20} color={colors.white} />
        <Text style={s.syncButtonText}>{syncing ? 'Syncing data…' : 'Sync data now'}</Text>
      </TouchableOpacity>

      <Pressable style={s.surveyAction} onPress={() => router.push('/surveys')}>
        <View style={s.surveyActionIcon}>
          <MaterialCommunityIcons name="clipboard-text-outline" size={20} color={colors.goldSoft} />
        </View>
        <View style={s.surveyActionText}>
          <Text style={s.surveyActionTitle}>Paid surveys</Text>
          <Text style={s.surveyActionBody}>Share your perspective and earn directly.</Text>
        </View>
        <MaterialCommunityIcons name="chevron-right" size={22} color={colors.textTertiary} />
      </Pressable>

      <Pressable style={s.secondaryAction} onPress={() => router.push('/data-profile')}>
        <Text style={s.secondaryActionText}>Open my data profile</Text>
        <MaterialCommunityIcons name="arrow-right" size={18} color={colors.goldSoft} />
      </Pressable>

      {(lastSyncedAt || lastSyncFeedback) && (
        <View style={s.feedback}>
          <Text style={s.feedbackTitle}>Sync status</Text>
          {lastSyncedAt ? <Text style={s.feedbackText}>Last synced {new Date(lastSyncedAt).toLocaleString()}</Text> : null}
          {lastSyncFeedback ? <Text style={s.feedbackText}>{lastSyncFeedback.message}</Text> : null}
        </View>
      )}
    </ScrollView>
  );
}

function StatusPill({ label, tone }: { label: string; tone: 'success' | 'warning' | 'neutral' }) {
  const dotStyle = tone === 'success' ? s.dotSuccess : tone === 'warning' ? s.dotWarning : s.dotNeutral;
  return (
    <View style={s.statusPill}>
      <View style={[s.dot, dotStyle]} />
      <Text style={s.statusText} numberOfLines={1}>{label}</Text>
    </View>
  );
}

function QualityMetric({ label, value }: { label: string; value: string }) {
  return (
    <View style={s.qualityMetric}>
      <Text style={s.qualityMetricValue} numberOfLines={1}>{value}</Text>
      <Text style={s.qualityMetricLabel}>{label}</Text>
    </View>
  );
}

function InfoRow({
  icon,
  label,
  value,
  last,
}: {
  icon: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  label: string;
  value: string;
  last?: boolean;
}) {
  return (
    <View style={[s.infoRow, !last && s.infoRowBorder]}>
      <View style={s.infoLabelWrap}>
        <MaterialCommunityIcons name={icon} size={18} color={colors.textTertiary} />
        <Text style={s.infoLabel}>{label}</Text>
      </View>
      <Text style={s.infoValue} numberOfLines={1}>{value}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.bg },
  container: { padding: spacing.xl, paddingBottom: spacing.xxxxl },

  header: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: spacing.xxl },
  kicker: { color: colors.goldSoft, fontSize: font.xs, fontWeight: '700', letterSpacing: 1.5, textTransform: 'uppercase' },
  goldRule: { height: 2, width: 38, backgroundColor: colors.gold, marginTop: spacing.sm },
  title: { color: colors.white, fontSize: font.xxl, fontWeight: '700', lineHeight: 35, marginTop: spacing.lg },
  avatar: { width: 42, height: 42, borderRadius: radius.full, borderWidth: 1, borderColor: colors.borderStrong, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: colors.goldSoft, fontSize: font.lg, fontWeight: '700' },

  valueCard: { backgroundColor: colors.cardRaised, borderColor: colors.borderStrong, borderWidth: 1, borderRadius: radius.lg, padding: spacing.xl, marginBottom: spacing.lg },
  valueHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  valueLabel: { color: colors.textSecondary, fontSize: font.sm },
  valueAmount: { color: colors.white, fontSize: font.hero, fontWeight: '700', marginTop: spacing.xs },
  valueMark: { width: 42, height: 42, borderRadius: radius.md, backgroundColor: colors.goldDim, alignItems: 'center', justifyContent: 'center' },
  valueDescription: { color: colors.textTertiary, fontSize: font.sm, lineHeight: 19, marginTop: spacing.md },

  statusRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.xl },
  statusPill: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, borderRadius: radius.full, backgroundColor: colors.bgRaised, borderWidth: 1, borderColor: colors.border, paddingVertical: 10, paddingHorizontal: spacing.md },
  dot: { width: 7, height: 7, borderRadius: radius.full },
  dotSuccess: { backgroundColor: colors.success },
  dotWarning: { backgroundColor: colors.warning },
  dotNeutral: { backgroundColor: colors.textMuted },
  statusText: { color: colors.textSecondary, fontSize: font.sm, fontWeight: '600', flexShrink: 1 },

  qualityCard: { backgroundColor: colors.bgRaised, borderColor: colors.border, borderWidth: 1, borderRadius: radius.lg, padding: spacing.lg, marginBottom: spacing.xl },
  qualityHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: spacing.lg },
  qualityTitle: { color: colors.white, fontSize: font.lg, fontWeight: '700', marginTop: 3 },
  qualityMetrics: { flexDirection: 'row', gap: spacing.sm },
  qualityMetric: { flex: 1, minWidth: 0, backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: radius.md, padding: spacing.md },
  qualityMetricValue: { color: colors.white, fontSize: font.md, fontWeight: '700', textTransform: 'capitalize' },
  qualityMetricLabel: { color: colors.textMuted, fontSize: font.xs, marginTop: 4 },
  qualityEmpty: { color: colors.textTertiary, fontSize: font.sm, lineHeight: 19 },

  notice: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, borderRadius: radius.md, borderWidth: 1, borderColor: colors.gold, backgroundColor: colors.goldDim, padding: spacing.lg, marginBottom: spacing.xl },
  noticeText: { flex: 1 },
  noticeTitle: { color: colors.white, fontSize: font.md, fontWeight: '700' },
  noticeBody: { color: colors.textSecondary, fontSize: font.sm, lineHeight: 18, marginTop: 2 },

  claimCard: { backgroundColor: colors.card, borderColor: colors.warning, borderWidth: 1, borderRadius: radius.lg, marginBottom: spacing.xl, padding: spacing.lg },
  claimTitle: { color: colors.white, fontSize: font.lg, fontWeight: '700', marginTop: spacing.sm },
  claimBody: { color: colors.textSecondary, fontSize: font.sm, lineHeight: 20, marginTop: spacing.sm },
  claimButton: { alignSelf: 'flex-start', backgroundColor: colors.gold, borderRadius: radius.md, marginTop: spacing.lg, paddingHorizontal: spacing.lg, paddingVertical: 11 },
  claimButtonText: { color: colors.bg, fontSize: font.sm, fontWeight: '700' },

  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: spacing.md },
  sectionKicker: { color: colors.textMuted, fontSize: font.xs, fontWeight: '700', letterSpacing: 1.1, textTransform: 'uppercase' },
  sectionTitle: { color: colors.white, fontSize: font.xl, fontWeight: '700', marginTop: 3 },
  actionLink: { color: colors.goldSoft, fontSize: font.sm, fontWeight: '700' },

  snapshotCard: { backgroundColor: colors.bgRaised, borderColor: colors.border, borderWidth: 1, borderRadius: radius.lg, paddingHorizontal: spacing.lg, marginBottom: spacing.lg },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: spacing.lg, gap: spacing.md },
  infoRowBorder: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.separator },
  infoLabelWrap: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flex: 1 },
  infoLabel: { color: colors.textSecondary, fontSize: font.md },
  infoValue: { color: colors.white, fontSize: font.md, fontWeight: '700', maxWidth: '52%', textAlign: 'right' },
  emptyState: { alignItems: 'center', paddingVertical: spacing.xxxl },
  emptyTitle: { color: colors.white, fontSize: font.md, fontWeight: '700', marginTop: spacing.md },
  emptyBody: { color: colors.textTertiary, fontSize: font.sm, marginTop: spacing.xs, textAlign: 'center' },

  syncButton: { flexDirection: 'row', gap: spacing.sm, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.accent, borderRadius: radius.md, paddingVertical: 15 },
  syncButtonText: { color: colors.white, fontSize: font.md, fontWeight: '700' },
  buttonDisabled: { opacity: 0.55 },
  surveyAction: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, backgroundColor: colors.bgRaised, borderColor: colors.border, borderWidth: 1, borderRadius: radius.lg, padding: spacing.lg, marginTop: spacing.lg },
  surveyActionIcon: { width: 40, height: 40, borderRadius: radius.md, backgroundColor: colors.goldDim, alignItems: 'center', justifyContent: 'center' },
  surveyActionText: { flex: 1 },
  surveyActionTitle: { color: colors.white, fontSize: font.md, fontWeight: '700' },
  surveyActionBody: { color: colors.textTertiary, fontSize: font.sm, marginTop: 3 },

  secondaryAction: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, paddingVertical: spacing.lg },
  secondaryActionText: { color: colors.goldSoft, fontSize: font.sm, fontWeight: '700' },

  feedback: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.separator, marginTop: spacing.md, paddingTop: spacing.lg },
  feedbackTitle: { color: colors.textSecondary, fontSize: font.sm, fontWeight: '700', marginBottom: spacing.xs },
  feedbackText: { color: colors.textTertiary, fontSize: font.xs, lineHeight: 18 },
});
