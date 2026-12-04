import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

import { useDataContext } from '../src/context/DataContext';
import { colors, font, radius, spacing } from '../src/theme';
import {
  getDataProfileOverview,
  type DataProfileModule,
  type DataProfileOverview,
} from '../src/services/dataProfile';

type ProfileSection = {
  key: keyof DataProfileOverview['modules'];
  title: string;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  fields: string[];
  summary: string;
};

const sections: ProfileSection[] = [
  {
    key: 'connectivity',
    title: 'Connection quality',
    icon: 'wifi-check',
    fields: ['Network type', 'Connection and internet reachability', 'Carrier when available', 'Collection time'],
    summary: 'Used to create daily reliability summaries, not a browsing history.',
  },
  {
    key: 'device_health',
    title: 'Device health',
    icon: 'cellphone-cog',
    fields: ['Model, brand, and OS version', 'Memory capacity', 'Battery level and charge state', 'Screen dimensions'],
    summary: 'Helps describe the device context behind opted-in data.',
  },
  {
    key: 'location_coarse',
    title: 'Coarse location',
    icon: 'map-marker-radius-outline',
    fields: ['City and region', 'Postal area', 'Country', 'Location accuracy bucket'],
    summary: 'Sovrn does not store latitude, longitude, street address, or place name.',
  },
  {
    key: 'activity_rhythm',
    title: 'Phone usage rhythm',
    icon: 'chart-timeline-variant',
    fields: ['Daily app count', 'Total foreground time', 'Collection window', 'Permission state'],
    summary: 'Not active yet. Sovrn does not currently collect app names, browsing history, notification content, calls, or messages.',
  },
];

export default function DataProfileScreen() {
  const router = useRouter();
  const { demographics, snapshot } = useDataContext();
  const [overview, setOverview] = useState<DataProfileOverview | null>(null);
  const [loading, setLoading] = useState(true);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    const next = await getDataProfileOverview();
    setOverview(next);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  return (
    <ScrollView style={s.scroll} contentContainerStyle={s.container} showsVerticalScrollIndicator={false}>
      <View style={s.header}>
        <View style={s.headerText}>
          <Text style={s.kicker}>Contributor transparency</Text>
          <View style={s.goldRule} />
          <Text style={s.title}>Your data profile</Text>
          <Text style={s.subtitle}>A live inventory of what Sovrn can collect from this device and what it does not access.</Text>
        </View>
        <Pressable onPress={() => router.back()} hitSlop={10} style={s.closeButton}>
          <MaterialCommunityIcons name="close" size={22} color={colors.textSecondary} />
        </Pressable>
      </View>

      <View style={s.scopeCard}>
        <MaterialCommunityIcons name="shield-check-outline" size={22} color={colors.goldSoft} />
        <View style={s.scopeText}>
          <Text style={s.scopeTitle}>Your permissions set the boundary</Text>
          <Text style={s.scopeBody}>A category only contributes when Collect is enabled. Share controls whether eligible pooled marketplace datasets can include it.</Text>
        </View>
      </View>

      <SectionTitle label="This device" />
      <View style={s.panel}>
        <DetailRow icon="cellphone" label="Model" value={snapshot?.modelName ?? 'Not captured'} />
        <DetailRow icon="android" label="Operating system" value={snapshot?.osVersion ?? 'Not captured'} />
        <DetailRow icon="battery-medium" label="Latest battery" value={snapshot?.batteryLevel == null ? 'Not captured' : `${Math.round(snapshot.batteryLevel * 100)}%`} />
        <DetailRow icon="clock-outline" label="Last snapshot" value={snapshot ? new Date(snapshot.timestamp).toLocaleString() : 'Not captured'} last />
      </View>

      <SectionTitle label="What Sovrn stores" />
      {loading ? (
        <View style={s.loading}><ActivityIndicator color={colors.goldSoft} /><Text style={s.loadingText}>Reading your collection profile…</Text></View>
      ) : (
        sections.map((section) => {
          const module = overview?.modules[section.key];
          return <CollectionCard key={section.key} section={section} module={module} locationPermission={overview?.locationPermission} eventsReadable={overview?.eventsReadable ?? false} />;
        })
      )}

      <SectionTitle label="Profile you provide" />
      <View style={s.panel}>
        <DetailRow icon="account-details-outline" label="Age range" value={demographics.ageRange || 'Not provided'} />
        <DetailRow icon="briefcase-outline" label="Industry or role" value={demographics.industry || 'Not provided'} />
        <DetailRow icon="map-outline" label="Region" value={demographics.region || 'Not provided'} />
        <DetailRow icon="home-outline" label="Household size" value={demographics.householdSize || 'Not provided'} />
        <DetailRow icon="devices" label="Devices owned" value={demographics.devicesOwned.length ? demographics.devicesOwned.join(', ') : 'Not provided'} last />
      </View>

      <SectionTitle label="Other apps and your phone" />
      <View style={s.otherAppsCard}>
        <View style={s.otherAppsIcon}><MaterialCommunityIcons name="eye-off-outline" size={21} color={colors.goldSoft} /></View>
        <View style={s.otherAppsText}>
          <Text style={s.otherAppsTitle}>Sovrn does not inspect other apps</Text>
          <Text style={s.otherAppsBody}>Android does not provide a reliable universal list of trackers or data collection inside other apps. Sovrn does not scan installed apps, read their analytics, or access their private storage.</Text>
          <TouchableOpacity onPress={() => void Linking.openSettings()} activeOpacity={0.8} style={s.settingsLink}>
            <Text style={s.settingsLinkText}>Open Android app settings</Text>
            <MaterialCommunityIcons name="open-in-new" size={16} color={colors.goldSoft} />
          </TouchableOpacity>
        </View>
      </View>

      <View style={s.neverCard}>
        <Text style={s.neverTitle}>Never collected by Sovrn</Text>
        <View style={s.neverTags}>
          {['App names', 'Web history', 'Messages', 'Contacts', 'Photos', 'Precise location'].map((item) => (
            <View key={item} style={s.neverTag}><Text style={s.neverTagText}>{item}</Text></View>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

function CollectionCard({
  section,
  module,
  locationPermission,
  eventsReadable = false,
}: {
  section: ProfileSection;
  module?: DataProfileModule;
  locationPermission?: DataProfileOverview['locationPermission'];
  eventsReadable: boolean;
}) {
  const active = module?.canCollect ?? false;
  const notCollectingYet = section.key === 'activity_rhythm' && !module?.lastCollectedAt;
  const summary = section.key === 'activity_rhythm' && !notCollectingYet
    ? 'Creates an aggregate daily usage summary from Android Usage Access. Sovrn does not collect app names, browsing history, notification content, calls, or messages.'
    : section.summary;
  const recordLabel = !eventsReadable
    ? 'Unavailable'
    : notCollectingYet
      ? 'Not active'
      : module?.recordCount == null
        ? 'Profile data'
        : `${module.recordCount} records`;
  const collectionStatus = !active
    ? 'Collection is off'
    : notCollectingYet
      ? 'Enabled, not collecting yet'
      : module?.canShare
        ? 'Collecting and eligible to share'
        : 'Collecting privately';
  const locationNote = section.key === 'location_coarse' && locationPermission
    ? `Android location access: ${locationPermission}`
    : null;

  return (
    <View style={[s.collectionCard, active && s.collectionCardActive]}>
      <View style={s.collectionHeader}>
        <View style={s.collectionIcon}><MaterialCommunityIcons name={section.icon} size={20} color={active ? colors.goldSoft : colors.textTertiary} /></View>
        <View style={s.collectionTitleWrap}>
          <Text style={s.collectionTitle}>{section.title}</Text>
          <Text style={s.collectionStatus}>{collectionStatus}</Text>
        </View>
        <View style={[s.recordBadge, active && s.recordBadgeActive]}><Text style={[s.recordText, active && s.recordTextActive]}>{recordLabel}</Text></View>
      </View>
      <Text style={s.collectionSummary}>{summary}</Text>
      <View style={s.fieldList}>
        {section.fields.map((field) => (
          <View key={field} style={s.fieldRow}><MaterialCommunityIcons name="check" size={15} color={colors.goldSoft} /><Text style={s.fieldText}>{field}</Text></View>
        ))}
      </View>
      {locationNote ? <Text style={s.locationNote}>{locationNote}</Text> : null}
      {!eventsReadable ? <Text style={s.lastCollected}>Record totals are temporarily unavailable. Try again after your next sync.</Text> : null}
      {eventsReadable && module?.lastCollectedAt ? <Text style={s.lastCollected}>Last collected {new Date(module.lastCollectedAt).toLocaleString()}</Text> : null}
    </View>
  );
}

function SectionTitle({ label }: { label: string }) {
  return <Text style={s.sectionLabel}>{label}</Text>;
}

function DetailRow({
  icon,
  label,
  value,
  last,
}: {
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  label: string;
  value: string;
  last?: boolean;
}) {
  return (
    <View style={[s.detailRow, !last && s.detailBorder]}>
      <View style={s.detailLabelWrap}><MaterialCommunityIcons name={icon} size={18} color={colors.textTertiary} /><Text style={s.detailLabel}>{label}</Text></View>
      <Text style={s.detailValue} numberOfLines={2}>{value}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.bg },
  container: { padding: spacing.xl, paddingBottom: spacing.xxxxl },
  header: { flexDirection: 'row', gap: spacing.md, justifyContent: 'space-between', marginBottom: spacing.xl },
  headerText: { flex: 1 },
  kicker: { color: colors.goldSoft, fontSize: font.xs, fontWeight: '700', letterSpacing: 1.5, textTransform: 'uppercase' },
  goldRule: { width: 38, height: 2, backgroundColor: colors.gold, marginTop: spacing.sm },
  title: { color: colors.white, fontSize: font.xxl, fontWeight: '700', marginTop: spacing.lg },
  subtitle: { color: colors.textSecondary, fontSize: font.md, lineHeight: 22, marginTop: spacing.sm },
  closeButton: { width: 38, height: 38, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  scopeCard: { flexDirection: 'row', gap: spacing.md, borderColor: colors.gold, borderWidth: 1, borderRadius: radius.md, backgroundColor: colors.goldDim, padding: spacing.lg },
  scopeText: { flex: 1 },
  scopeTitle: { color: colors.white, fontSize: font.md, fontWeight: '700' },
  scopeBody: { color: colors.textSecondary, fontSize: font.sm, lineHeight: 19, marginTop: 3 },
  sectionLabel: { color: colors.textMuted, fontSize: font.xs, fontWeight: '700', letterSpacing: 1.1, textTransform: 'uppercase', marginTop: spacing.xxl, marginBottom: spacing.sm },
  panel: { borderColor: colors.border, borderWidth: 1, borderRadius: radius.lg, backgroundColor: colors.bgRaised, paddingHorizontal: spacing.lg },
  detailRow: { minHeight: 59, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  detailBorder: { borderBottomColor: colors.separator, borderBottomWidth: StyleSheet.hairlineWidth },
  detailLabelWrap: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flex: 1 },
  detailLabel: { color: colors.textSecondary, fontSize: font.sm },
  detailValue: { color: colors.white, fontSize: font.sm, fontWeight: '700', maxWidth: '55%', textAlign: 'right' },
  loading: { paddingVertical: spacing.xxxl, alignItems: 'center', gap: spacing.md },
  loadingText: { color: colors.textTertiary, fontSize: font.sm },
  collectionCard: { borderColor: colors.border, borderWidth: 1, borderRadius: radius.lg, backgroundColor: colors.bgRaised, padding: spacing.lg, marginBottom: spacing.md },
  collectionCardActive: { borderColor: colors.borderStrong },
  collectionHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  collectionIcon: { width: 36, height: 36, borderRadius: radius.sm, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  collectionTitleWrap: { flex: 1, minWidth: 0 },
  collectionTitle: { color: colors.white, fontSize: font.md, fontWeight: '700' },
  collectionStatus: { color: colors.textTertiary, fontSize: font.xs, marginTop: 2 },
  recordBadge: { borderColor: colors.borderStrong, borderWidth: 1, borderRadius: radius.full, paddingHorizontal: 8, paddingVertical: 5, maxWidth: 96 },
  recordBadgeActive: { borderColor: colors.gold },
  recordText: { color: colors.textMuted, fontSize: 10, fontWeight: '700', textAlign: 'center' },
  recordTextActive: { color: colors.goldSoft },
  collectionSummary: { color: colors.textSecondary, fontSize: font.sm, lineHeight: 19, marginTop: spacing.md },
  fieldList: { gap: 7, marginTop: spacing.md },
  fieldRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  fieldText: { color: colors.textTertiary, fontSize: font.sm, flex: 1 },
  locationNote: { color: colors.goldSoft, fontSize: font.xs, marginTop: spacing.md },
  lastCollected: { color: colors.textMuted, fontSize: font.xs, marginTop: spacing.sm },
  otherAppsCard: { flexDirection: 'row', gap: spacing.md, borderColor: colors.border, borderWidth: 1, borderRadius: radius.lg, backgroundColor: colors.bgRaised, padding: spacing.lg },
  otherAppsIcon: { width: 38, height: 38, borderRadius: radius.sm, backgroundColor: colors.goldDim, alignItems: 'center', justifyContent: 'center' },
  otherAppsText: { flex: 1 },
  otherAppsTitle: { color: colors.white, fontSize: font.md, fontWeight: '700' },
  otherAppsBody: { color: colors.textSecondary, fontSize: font.sm, lineHeight: 19, marginTop: 4 },
  settingsLink: { flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start', marginTop: spacing.md },
  settingsLinkText: { color: colors.goldSoft, fontSize: font.sm, fontWeight: '700' },
  neverCard: { borderColor: colors.border, borderWidth: 1, borderRadius: radius.lg, backgroundColor: colors.surface, padding: spacing.lg, marginTop: spacing.xxl },
  neverTitle: { color: colors.white, fontSize: font.md, fontWeight: '700' },
  neverTags: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.md },
  neverTag: { borderColor: colors.borderStrong, borderWidth: 1, borderRadius: radius.full, paddingHorizontal: spacing.md, paddingVertical: 7 },
  neverTagText: { color: colors.textTertiary, fontSize: font.xs, fontWeight: '600' },
});
