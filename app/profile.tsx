import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet, Alert, Linking } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../src/context/AuthContext';
import { supabase } from '../src/lib/supabase';
import { useState } from 'react';
import Constants from 'expo-constants';
import { colors, spacing, radius, font } from '../src/theme';

export default function ProfileScreen() {
  const { session } = useAuth();
  const [displayName, setDisplayName] = useState(session?.user?.user_metadata?.display_name ?? '');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const email = session?.user?.email ?? '';
  const initials = email.slice(0, 2).toUpperCase() || 'SV';

  async function handleSave() {
    setSaving(true);
    const { error } = await supabase.auth.updateUser({ data: { display_name: displayName } });
    setSaving(false);
    Alert.alert(error ? 'Unable to save' : 'Profile saved', error ? error.message : 'Your profile name has been updated.');
  }

  async function handleDeleteAccount() {
    if (!session?.access_token) {
      Alert.alert('Error', 'You must be signed in to delete your account.');
      return;
    }

    Alert.alert(
      'Delete account?',
      'This permanently deletes your Sovrn account, profile, permissions, and contributed data. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setDeleting(true);
            try {
              const siteUrl = Constants.expoConfig?.extra?.siteUrl ?? 'https://getsovrn.com';
              const response = await fetch(`${siteUrl}/api/account-delete`, {
                method: 'DELETE',
                headers: { Authorization: `Bearer ${session.access_token}`, 'Content-Type': 'application/json' },
              });
              const body = await response.json().catch(() => ({}));
              if (!response.ok) throw new Error(body.error ?? 'Account deletion failed.');
              await supabase.auth.signOut();
              Alert.alert('Account deleted', 'Your account and contributed data were deleted.');
            } catch (error) {
              Alert.alert('Unable to delete account', error instanceof Error ? error.message : 'Could not delete your account. Please try again.');
            } finally {
              setDeleting(false);
            }
          },
        },
      ],
    );
  }

  return (
    <ScrollView style={s.scroll} contentContainerStyle={s.container} showsVerticalScrollIndicator={false}>
      <Text style={s.kicker}>Account</Text>
      <View style={s.goldRule} />
      <Text style={s.title}>Your profile</Text>

      <View style={s.identity}>
        <View style={s.avatar}><Text style={s.avatarText}>{initials}</Text></View>
        <View style={s.identityText}>
          <Text style={s.identityLabel}>Sovrn contributor</Text>
          <Text style={s.email} numberOfLines={1}>{email}</Text>
        </View>
      </View>

      <Text style={s.sectionLabel}>Profile name</Text>
      <View style={s.editCard}>
        <TextInput
          style={s.input}
          value={displayName}
          onChangeText={setDisplayName}
          placeholder="Your name"
          placeholderTextColor={colors.textMuted}
        />
        <TouchableOpacity style={[s.saveBtn, saving && s.buttonDisabled]} onPress={handleSave} disabled={saving} activeOpacity={0.85}>
          <Text style={s.saveBtnText}>{saving ? 'Saving…' : 'Save changes'}</Text>
        </TouchableOpacity>
      </View>

      <Text style={s.sectionLabel}>Account details</Text>
      <View style={s.panel}>
        <InfoRow icon="calendar-outline" label="Member since" value={formatDate(session?.user?.created_at)} />
        <InfoRow icon="shield-account-outline" label="Sign-in method" value={session?.user?.app_metadata?.provider ?? 'email'} last />
      </View>

      <Text style={s.sectionLabel}>Support</Text>
      <View style={s.panel}>
        <TouchableOpacity onPress={() => Linking.openURL('https://getsovrn.com/privacy')} activeOpacity={0.75}>
          <LinkRow icon="shield-check-outline" label="Privacy policy" />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => Linking.openURL('https://getsovrn.com/account-deletion')} activeOpacity={0.75}>
          <LinkRow icon="file-document-outline" label="Account deletion" last />
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={s.signOutBtn} onPress={() => void supabase.auth.signOut()} activeOpacity={0.8}>
        <MaterialCommunityIcons name="logout-variant" size={19} color={colors.danger} />
        <Text style={s.signOutText}>Sign out</Text>
      </TouchableOpacity>

      <View style={s.dangerPanel}>
        <View style={s.dangerHeading}>
          <MaterialCommunityIcons name="alert-outline" size={20} color={colors.danger} />
          <Text style={s.dangerTitle}>Delete account</Text>
        </View>
        <Text style={s.dangerHelp}>Permanently remove your profile, permissions, and contributed data from Sovrn.</Text>
        <TouchableOpacity style={[s.deleteBtn, deleting && s.buttonDisabled]} onPress={handleDeleteAccount} disabled={deleting} activeOpacity={0.8}>
          <Text style={s.deleteText}>{deleting ? 'Deleting account…' : 'Delete account permanently'}</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

function InfoRow({ icon, label, value, last }: { icon: keyof typeof MaterialCommunityIcons.glyphMap; label: string; value: string; last?: boolean }) {
  return (
    <View style={[s.row, !last && s.rowBorder]}>
      <View style={s.rowLabelWrap}>
        <MaterialCommunityIcons name={icon} size={18} color={colors.textTertiary} />
        <Text style={s.rowLabel}>{label}</Text>
      </View>
      <Text style={s.rowValue}>{value}</Text>
    </View>
  );
}

function LinkRow({ icon, label, last }: { icon: keyof typeof MaterialCommunityIcons.glyphMap; label: string; last?: boolean }) {
  return (
    <View style={[s.row, !last && s.rowBorder]}>
      <View style={s.rowLabelWrap}>
        <MaterialCommunityIcons name={icon} size={18} color={colors.goldSoft} />
        <Text style={s.rowLabel}>{label}</Text>
      </View>
      <MaterialCommunityIcons name="chevron-right" size={21} color={colors.textMuted} />
    </View>
  );
}

function formatDate(date?: string) {
  if (!date) return 'Not available';
  return new Date(date).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

const s = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.bg },
  container: { padding: spacing.xl, paddingBottom: spacing.xxxxl },
  kicker: { color: colors.goldSoft, fontSize: font.xs, fontWeight: '700', letterSpacing: 1.5, textTransform: 'uppercase' },
  goldRule: { width: 38, height: 2, backgroundColor: colors.gold, marginTop: spacing.sm },
  title: { color: colors.white, fontSize: font.xxl, fontWeight: '700', marginTop: spacing.lg, marginBottom: spacing.xl },
  identity: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, backgroundColor: colors.bgRaised, borderColor: colors.border, borderWidth: 1, borderRadius: radius.lg, padding: spacing.lg, marginBottom: spacing.xl },
  avatar: { width: 54, height: 54, borderRadius: radius.md, backgroundColor: colors.goldDim, borderWidth: 1, borderColor: colors.gold, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: colors.goldSoft, fontSize: font.lg, fontWeight: '700' },
  identityText: { flex: 1, minWidth: 0 },
  identityLabel: { color: colors.textMuted, fontSize: font.xs, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase' },
  email: { color: colors.white, fontSize: font.md, marginTop: 4 },
  sectionLabel: { color: colors.textMuted, fontSize: font.xs, fontWeight: '700', letterSpacing: 1.15, textTransform: 'uppercase', marginBottom: spacing.sm, marginTop: spacing.xl },
  editCard: { backgroundColor: colors.bgRaised, borderColor: colors.border, borderWidth: 1, borderRadius: radius.lg, padding: spacing.lg },
  input: { minHeight: 48, backgroundColor: colors.surface, borderColor: colors.borderStrong, borderWidth: 1, borderRadius: radius.md, color: colors.white, paddingHorizontal: spacing.md, fontSize: font.md, marginBottom: spacing.md },
  saveBtn: { backgroundColor: colors.accent, borderRadius: radius.md, paddingVertical: 14, alignItems: 'center' },
  saveBtnText: { color: colors.white, fontSize: font.md, fontWeight: '700' },
  panel: { backgroundColor: colors.bgRaised, borderColor: colors.border, borderWidth: 1, borderRadius: radius.lg, paddingHorizontal: spacing.lg },
  row: { minHeight: 62, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.md },
  rowBorder: { borderBottomColor: colors.separator, borderBottomWidth: StyleSheet.hairlineWidth },
  rowLabelWrap: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flex: 1 },
  rowLabel: { color: colors.textSecondary, fontSize: font.md },
  rowValue: { color: colors.white, fontSize: font.md, fontWeight: '700', textTransform: 'capitalize', textAlign: 'right' },
  signOutBtn: { borderColor: colors.danger, borderWidth: 1, borderRadius: radius.md, minHeight: 50, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: spacing.sm, marginTop: spacing.xxl },
  signOutText: { color: colors.danger, fontSize: font.md, fontWeight: '700' },
  dangerPanel: { marginTop: spacing.xl, padding: spacing.lg, borderColor: colors.danger, borderWidth: 1, backgroundColor: colors.dangerDim, borderRadius: radius.lg },
  dangerHeading: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  dangerTitle: { color: colors.danger, fontSize: font.md, fontWeight: '700' },
  dangerHelp: { color: colors.textSecondary, fontSize: font.sm, lineHeight: 20, marginTop: spacing.sm, marginBottom: spacing.lg },
  deleteBtn: { borderColor: colors.danger, borderWidth: 1, borderRadius: radius.md, paddingVertical: 13, alignItems: 'center' },
  deleteText: { color: colors.danger, fontSize: font.sm, fontWeight: '700' },
  buttonDisabled: { opacity: 0.55 },
});
