import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

import { supabase } from '../src/lib/supabase';
import { colors, font, radius, spacing } from '../src/theme';

type Survey = {
  id: string;
  title: string;
  description: string;
  question_json: {
    prompt?: string;
    options?: string[];
    survey_kind?: string;
    market_offer?: {
      module_label?: string;
      offer_cents?: number;
      currency?: string;
      cadence?: string;
      market_test?: boolean;
      is_guaranteed?: boolean;
      disclaimer?: string;
    };
  };
  reward_cents: number;
};

function formatOffer(offer: NonNullable<Survey['question_json']['market_offer']>) {
  if (typeof offer.offer_cents !== 'number') return null;

  const value = `$${(offer.offer_cents / 100).toFixed(2)}`;

  return offer.cadence ? `${value}/${offer.cadence}` : value;
}

export default function SurveysScreen() {
  const router = useRouter();
  const [surveys, setSurveys] = useState<Survey[]>([]);
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [submittingId, setSubmittingId] = useState<string | null>(null);

  const loadSurveys = useCallback(async () => {
    setLoading(true);
    const [{ data: surveyRows, error: surveyError }, { data: responseRows, error: responseError }] =
      await Promise.all([
        supabase
          .from('micro_surveys')
          .select('id, title, description, question_json, reward_cents')
          .order('created_at', { ascending: false })
          .limit(8),
        supabase.from('micro_survey_responses').select('survey_id'),
      ]);

    if (surveyError || responseError) {
      Alert.alert('Unable to load surveys', 'Please try again in a moment.');
      console.warn('loadSurveys error:', surveyError?.message ?? responseError?.message);
    } else {
      setSurveys((surveyRows ?? []) as Survey[]);
      setCompletedIds((responseRows ?? []).map((response) => response.survey_id));
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadSurveys();
  }, [loadSurveys]);

  async function submitSurvey(survey: Survey) {
    const answer = selectedAnswers[survey.id];
    if (!answer) {
      Alert.alert('Choose an answer', 'Select one answer before submitting.');
      return;
    }

    setSubmittingId(survey.id);
    const { error } = await supabase.rpc('submit_micro_survey_response', {
      p_survey_id: survey.id,
      p_answer_value: answer,
    });
    setSubmittingId(null);

    if (error) {
      Alert.alert('Unable to submit', error.message);
      return;
    }

    setCompletedIds((current) => [...current, survey.id]);
    Alert.alert(
      'Response received',
      `You earned $${(survey.reward_cents / 100).toFixed(2)}. It has been added to your Sovrn balance.`,
    );
  }

  return (
    <ScrollView style={s.scroll} contentContainerStyle={s.container} showsVerticalScrollIndicator={false}>
      <View style={s.header}>
        <View>
          <Text style={s.kicker}>Contributor rewards</Text>
          <View style={s.goldRule} />
          <Text style={s.title}>Paid surveys</Text>
          <Text style={s.subtitle}>Share your perspective directly. You will always see the reward before you answer.</Text>
        </View>
        <Pressable onPress={() => router.back()} hitSlop={10} style={s.closeButton}>
          <MaterialCommunityIcons name="close" size={22} color={colors.textSecondary} />
        </Pressable>
      </View>

      <View style={s.notice}>
        <MaterialCommunityIcons name="shield-check-outline" size={20} color={colors.goldSoft} />
        <Text style={s.noticeText}>Survey answers are voluntary. They are kept separate from your device data and reward only one completion per survey.</Text>
      </View>

      {loading ? (
        <View style={s.loading}>
          <ActivityIndicator color={colors.goldSoft} />
          <Text style={s.loadingText}>Finding available surveys…</Text>
        </View>
      ) : surveys.length === 0 ? (
        <View style={s.emptyCard}>
          <MaterialCommunityIcons name="clipboard-text-clock-outline" size={34} color={colors.goldSoft} />
          <Text style={s.emptyTitle}>Nothing waiting right now</Text>
          <Text style={s.emptyBody}>New paid surveys appear here when they match the contributor pool.</Text>
          <TouchableOpacity style={s.refreshButton} onPress={loadSurveys} activeOpacity={0.8}>
            <Text style={s.refreshButtonText}>Check again</Text>
          </TouchableOpacity>
        </View>
      ) : (
        surveys.map((survey) => {
          const completed = completedIds.includes(survey.id);
          const options = survey.question_json?.options ?? [];
          const marketOffer = survey.question_json?.market_offer;
          const offerValue = marketOffer ? formatOffer(marketOffer) : null;

          return (
            <View key={survey.id} style={s.surveyCard}>
              <View style={s.rewardRow}>
                <Text style={s.rewardLabel}>Reward</Text>
                <Text style={s.rewardValue}>$${(survey.reward_cents / 100).toFixed(2)}</Text>
              </View>
              <Text style={s.surveyTitle}>{survey.title}</Text>
              {survey.description ? <Text style={s.surveyDescription}>{survey.description}</Text> : null}

              {marketOffer ? (
                <View style={s.marketOfferCard}>
                  <View style={s.marketOfferHeader}>
                    <View style={s.marketOfferLabelWrap}>
                      <MaterialCommunityIcons name="chart-line-variant" size={18} color={colors.goldSoft} />
                      <Text style={s.marketOfferLabel}>
                        {offerValue ? 'Illustrative market offer' : 'Market preference research'}
                      </Text>
                    </View>
                    {offerValue ? <Text style={s.marketOfferValue}>{offerValue}</Text> : null}
                  </View>
                  {marketOffer.module_label ? <Text style={s.marketOfferModule}>{marketOffer.module_label}</Text> : null}
                  <Text style={s.marketOfferDisclaimer}>
                    {marketOffer.disclaimer ??
                      'Market offers can change with demand. This survey does not change your collection or sharing settings.'}
                  </Text>
                </View>
              ) : null}
              <Text style={s.prompt}>{survey.question_json?.prompt ?? 'Choose the answer that fits best.'}</Text>

              <View style={s.options}>
                {options.map((option) => {
                  const selected = selectedAnswers[survey.id] === option;
                  return (
                    <Pressable
                      key={option}
                      disabled={completed}
                      style={[s.option, selected && s.optionSelected, completed && s.optionDisabled]}
                      onPress={() => setSelectedAnswers((current) => ({ ...current, [survey.id]: option }))}
                    >
                      <View style={[s.radio, selected && s.radioSelected]}>
                        {selected ? <View style={s.radioDot} /> : null}
                      </View>
                      <Text style={[s.optionText, selected && s.optionTextSelected]}>{option}</Text>
                    </Pressable>
                  );
                })}
              </View>

              {completed ? (
                <View style={s.completed}>
                  <MaterialCommunityIcons name="check-circle-outline" size={19} color={colors.success} />
                  <Text style={s.completedText}>Completed and credited</Text>
                </View>
              ) : (
                <TouchableOpacity
                  style={[s.submitButton, submittingId === survey.id && s.buttonDisabled]}
                  onPress={() => void submitSurvey(survey)}
                  disabled={submittingId === survey.id}
                  activeOpacity={0.85}
                >
                  <Text style={s.submitText}>{submittingId === survey.id ? 'Submitting…' : 'Submit response'}</Text>
                </TouchableOpacity>
              )}
            </View>
          );
        })
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.bg },
  container: { padding: spacing.xl, paddingBottom: spacing.xxxxl },
  header: { flexDirection: 'row', gap: spacing.md, justifyContent: 'space-between', marginBottom: spacing.xl },
  kicker: { color: colors.goldSoft, fontSize: font.xs, fontWeight: '700', letterSpacing: 1.5, textTransform: 'uppercase' },
  goldRule: { width: 38, height: 2, backgroundColor: colors.gold, marginTop: spacing.sm },
  title: { color: colors.white, fontSize: font.xxl, fontWeight: '700', marginTop: spacing.lg },
  subtitle: { color: colors.textSecondary, fontSize: font.md, lineHeight: 22, marginTop: spacing.sm, maxWidth: 305 },
  closeButton: { width: 38, height: 38, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  notice: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start', borderColor: colors.gold, borderWidth: 1, borderRadius: radius.md, backgroundColor: colors.goldDim, padding: spacing.lg, marginBottom: spacing.xl },
  noticeText: { color: colors.textSecondary, fontSize: font.sm, lineHeight: 19, flex: 1 },
  loading: { alignItems: 'center', paddingVertical: spacing.xxxxl, gap: spacing.md },
  loadingText: { color: colors.textTertiary, fontSize: font.sm },
  emptyCard: { alignItems: 'center', borderColor: colors.border, borderWidth: 1, borderRadius: radius.lg, backgroundColor: colors.bgRaised, padding: spacing.xxxl },
  emptyTitle: { color: colors.white, fontSize: font.lg, fontWeight: '700', marginTop: spacing.lg },
  emptyBody: { color: colors.textSecondary, fontSize: font.sm, lineHeight: 20, textAlign: 'center', marginTop: spacing.sm },
  refreshButton: { marginTop: spacing.xl, borderColor: colors.gold, borderWidth: 1, borderRadius: radius.md, paddingHorizontal: spacing.lg, paddingVertical: 11 },
  refreshButtonText: { color: colors.goldSoft, fontSize: font.sm, fontWeight: '700' },
  surveyCard: { backgroundColor: colors.bgRaised, borderColor: colors.border, borderWidth: 1, borderRadius: radius.lg, padding: spacing.lg, marginBottom: spacing.lg },
  rewardRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rewardLabel: { color: colors.textMuted, fontSize: font.xs, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase' },
  rewardValue: { color: colors.goldSoft, fontSize: font.lg, fontWeight: '700' },
  surveyTitle: { color: colors.white, fontSize: font.lg, fontWeight: '700', marginTop: spacing.md },
  surveyDescription: { color: colors.textSecondary, fontSize: font.sm, lineHeight: 19, marginTop: spacing.xs },
  marketOfferCard: { borderColor: colors.gold, borderWidth: 1, borderRadius: radius.md, backgroundColor: colors.goldDim, padding: spacing.md, marginTop: spacing.lg },
  marketOfferHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  marketOfferLabelWrap: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flex: 1 },
  marketOfferLabel: { color: colors.goldSoft, fontSize: font.xs, fontWeight: '700', letterSpacing: 0.7, textTransform: 'uppercase', flexShrink: 1 },
  marketOfferValue: { color: colors.white, fontSize: font.md, fontWeight: '700' },
  marketOfferModule: { color: colors.white, fontSize: font.sm, fontWeight: '700', marginTop: spacing.sm },
  marketOfferDisclaimer: { color: colors.textSecondary, fontSize: font.xs, lineHeight: 18, marginTop: spacing.sm },
  prompt: { color: colors.white, fontSize: font.md, fontWeight: '600', lineHeight: 21, marginTop: spacing.lg },
  options: { gap: spacing.sm, marginTop: spacing.md },
  option: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, borderColor: colors.borderStrong, borderWidth: 1, borderRadius: radius.md, padding: spacing.md, backgroundColor: colors.surface },
  optionSelected: { borderColor: colors.gold, backgroundColor: colors.goldDim },
  optionDisabled: { opacity: 0.65 },
  radio: { width: 18, height: 18, borderRadius: radius.full, borderColor: colors.textMuted, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  radioSelected: { borderColor: colors.goldSoft },
  radioDot: { width: 8, height: 8, borderRadius: radius.full, backgroundColor: colors.goldSoft },
  optionText: { color: colors.textSecondary, fontSize: font.sm, flex: 1 },
  optionTextSelected: { color: colors.white, fontWeight: '700' },
  submitButton: { marginTop: spacing.lg, backgroundColor: colors.accent, borderRadius: radius.md, paddingVertical: 14, alignItems: 'center' },
  submitText: { color: colors.white, fontSize: font.md, fontWeight: '700' },
  completed: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: spacing.sm, marginTop: spacing.lg, paddingVertical: 13, backgroundColor: colors.successDim, borderRadius: radius.md },
  completedText: { color: colors.success, fontSize: font.sm, fontWeight: '700' },
  buttonDisabled: { opacity: 0.55 },
});
