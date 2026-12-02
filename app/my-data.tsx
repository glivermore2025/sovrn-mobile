import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet, Alert, Pressable } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useDataContext } from '../src/context/DataContext';
import { useState, type ComponentProps } from 'react';
import { colors, spacing, radius, font } from '../src/theme';

const deviceOptions = ['iPhone', 'Android Phone', 'PS5', 'Xbox', 'EV'];

export default function MyDataScreen() {
  const { demographics, persistDemographics, snapshot, refreshSnapshot } = useDataContext();
  const [draft, setDraft] = useState(demographics);
  const [saving, setSaving] = useState(false);

  async function saveDemographics() {
    setSaving(true);
    const ok = await persistDemographics(draft);
    setSaving(false);
    Alert.alert(ok ? 'Profile saved' : 'Unable to save', ok ? 'Your data profile is up to date.' : 'Please try again in a moment.');
  }

  function toggleDeviceOwned(deviceName: string) {
    setDraft((previous) => {
      const hasDevice = previous.devicesOwned.includes(deviceName);
      return {
        ...previous,
        devicesOwned: hasDevice
          ? previous.devicesOwned.filter((device) => device !== deviceName)
          : [...previous.devicesOwned, deviceName],
      };
    });
  }

  return (
    <ScrollView style={s.scroll} contentContainerStyle={s.container} showsVerticalScrollIndicator={false}>
      <Text style={s.kicker}>Contributor profile</Text>
      <View style={s.goldRule} />
      <Text style={s.title}>Make your data{'\n'}more useful.</Text>
      <Text style={s.subtitle}>These details improve how Sovrn matches your opted-in data to buyer-safe marketplace pools.</Text>

      <View style={s.formCard}>
        <Field
          label="Age range"
          value={draft.ageRange}
          placeholder="e.g. 25-34"
          onChangeText={(ageRange) => setDraft({ ...draft, ageRange })}
          keyboardType="default"
        />
        <Field
          label="Industry or role"
          value={draft.industry}
          placeholder="e.g. Healthcare analytics"
          onChangeText={(industry) => setDraft({ ...draft, industry })}
        />
        <Field
          label="Region"
          value={draft.region}
          placeholder="e.g. 94107 or CO"
          onChangeText={(region) => setDraft({ ...draft, region })}
        />
        <Field
          label="Household size"
          value={draft.householdSize}
          placeholder="e.g. 2"
          onChangeText={(householdSize) => setDraft({ ...draft, householdSize })}
          keyboardType="number-pad"
          last
        />
      </View>

      <View style={s.sectionHeader}>
        <View>
          <Text style={s.sectionKicker}>Optional context</Text>
          <Text style={s.sectionTitle}>Devices you own</Text>
        </View>
        <Text style={s.sectionHint}>Select all that apply</Text>
      </View>

      <View style={s.chipRow}>
        {deviceOptions.map((device) => {
          const active = draft.devicesOwned.includes(device);
          return (
            <Pressable
              key={device}
              style={[s.chip, active && s.chipActive]}
              onPress={() => toggleDeviceOwned(device)}
            >
              {active ? <MaterialCommunityIcons name="check" size={16} color={colors.bg} /> : null}
              <Text style={[s.chipText, active && s.chipTextActive]}>{device}</Text>
            </Pressable>
          );
        })}
      </View>

      <TouchableOpacity
        style={[s.saveBtn, saving && s.buttonDisabled]}
        onPress={saveDemographics}
        disabled={saving}
        activeOpacity={0.85}
      >
        <Text style={s.saveBtnText}>{saving ? 'Saving profile…' : 'Save data profile'}</Text>
      </TouchableOpacity>

      <View style={s.snapshotSection}>
        <View style={s.sectionHeader}>
          <View>
            <Text style={s.sectionKicker}>Connected device</Text>
            <Text style={s.sectionTitle}>Current snapshot</Text>
          </View>
          <Pressable onPress={refreshSnapshot} hitSlop={8}>
            <Text style={s.refreshLink}>Refresh</Text>
          </Pressable>
        </View>
        <View style={s.snapshotCard}>
          {snapshot ? (
            <>
              <SnapshotRow icon="cellphone" label="Model" value={snapshot.modelName ?? 'Unknown'} />
              <SnapshotRow icon="android" label="OS version" value={snapshot.osVersion ?? 'Unknown'} />
              <SnapshotRow icon="battery-medium" label="Battery" value={snapshot.batteryLevel != null ? Math.round(snapshot.batteryLevel * 100) + '%' : 'Unknown'} />
              <SnapshotRow icon="clock-outline" label="Captured" value={new Date(snapshot.timestamp).toLocaleString()} last />
            </>
          ) : (
            <View style={s.emptyState}>
              <MaterialCommunityIcons name="cellphone-link" size={26} color={colors.textTertiary} />
              <Text style={s.emptyText}>No snapshot captured yet.</Text>
            </View>
          )}
        </View>
      </View>
    </ScrollView>
  );
}

function Field({
  label,
  value,
  placeholder,
  onChangeText,
  keyboardType,
  last,
}: {
  label: string;
  value: string;
  placeholder: string;
  onChangeText: (value: string) => void;
  keyboardType?: 'default' | 'number-pad';
  last?: boolean;
}) {
  return (
    <View style={[s.field, !last && s.fieldBorder]}>
      <Text style={s.fieldLabel}>{label}</Text>
      <TextInput
        style={s.input}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        keyboardType={keyboardType}
      />
    </View>
  );
}

function SnapshotRow({
  icon,
  label,
  value,
  last,
}: {
  icon: ComponentProps<typeof MaterialCommunityIcons>['name'];
  label: string;
  value: string;
  last?: boolean;
}) {
  return (
    <View style={[s.snapRow, !last && s.snapRowBorder]}>
      <View style={s.snapLabelWrap}>
        <MaterialCommunityIcons name={icon} size={18} color={colors.textTertiary} />
        <Text style={s.snapLabel}>{label}</Text>
      </View>
      <Text style={s.snapValue} numberOfLines={2}>{value}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.bg },
  container: { padding: spacing.xl, paddingBottom: spacing.xxxxl },

  kicker: { color: colors.goldSoft, fontSize: font.xs, fontWeight: '700', letterSpacing: 1.5, textTransform: 'uppercase' },
  goldRule: { width: 38, height: 2, backgroundColor: colors.gold, marginTop: spacing.sm },
  title: { color: colors.white, fontSize: font.xxl, lineHeight: 36, fontWeight: '700', marginTop: spacing.lg },
  subtitle: { color: colors.textSecondary, fontSize: font.md, lineHeight: 22, marginTop: spacing.md, marginBottom: spacing.xxl },

  formCard: { backgroundColor: colors.bgRaised, borderColor: colors.border, borderWidth: 1, borderRadius: radius.lg, overflow: 'hidden', marginBottom: spacing.xl },
  field: { padding: spacing.lg },
  fieldBorder: { borderBottomColor: colors.separator, borderBottomWidth: StyleSheet.hairlineWidth },
  fieldLabel: { color: colors.textSecondary, fontSize: font.sm, fontWeight: '700', marginBottom: spacing.sm },
  input: { minHeight: 46, backgroundColor: colors.surface, borderColor: colors.borderStrong, borderWidth: 1, borderRadius: radius.md, color: colors.white, paddingHorizontal: spacing.md, fontSize: font.md },

  sectionHeader: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: spacing.md },
  sectionKicker: { color: colors.textMuted, fontSize: font.xs, fontWeight: '700', letterSpacing: 1.1, textTransform: 'uppercase' },
  sectionTitle: { color: colors.white, fontSize: font.xl, fontWeight: '700', marginTop: 3 },
  sectionHint: { color: colors.textMuted, fontSize: font.xs },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.xl },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 5, borderColor: colors.borderStrong, borderWidth: 1, borderRadius: radius.full, paddingHorizontal: spacing.lg, paddingVertical: 10, backgroundColor: colors.bgRaised },
  chipActive: { backgroundColor: colors.gold, borderColor: colors.gold },
  chipText: { color: colors.textSecondary, fontSize: font.sm, fontWeight: '700' },
  chipTextActive: { color: colors.bg },

  saveBtn: { backgroundColor: colors.accent, borderRadius: radius.md, paddingVertical: 15, alignItems: 'center', marginBottom: spacing.xxxl },
  saveBtnText: { color: colors.white, fontSize: font.md, fontWeight: '700' },
  buttonDisabled: { opacity: 0.55 },

  snapshotSection: {},
  refreshLink: { color: colors.goldSoft, fontSize: font.sm, fontWeight: '700' },
  snapshotCard: { backgroundColor: colors.bgRaised, borderColor: colors.border, borderWidth: 1, borderRadius: radius.lg, paddingHorizontal: spacing.lg },
  snapRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: spacing.md, paddingVertical: spacing.lg },
  snapRowBorder: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.separator },
  snapLabelWrap: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flex: 1 },
  snapLabel: { color: colors.textSecondary, fontSize: font.md },
  snapValue: { color: colors.white, fontSize: font.md, fontWeight: '700', maxWidth: '56%', textAlign: 'right' },
  emptyState: { alignItems: 'center', paddingVertical: spacing.xxxl },
  emptyText: { color: colors.textTertiary, fontSize: font.sm, marginTop: spacing.sm },
});
