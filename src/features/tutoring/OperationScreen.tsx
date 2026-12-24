import { useEffect, useState } from 'react';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ListFooter } from '@/components/ListFooter';
import { Chip } from '@/components/Chip';
import { TextInput } from '@/components/TextInput';
import { semantic } from '@/styles/colors';
import { gap, padding, radius } from '@/styles/measurement';
import { typography } from '@/styles/typography';
import { useOnboarding } from '@/features/onboarding/OnboardingProvider';
import { TutoringFormLayout } from './TutoringFormLayout';
import { loadDraft, saveDraft } from '@/utils/draftStorage';
import { OperationTypeModal } from './OperationTypeModal';
import { TUTORING_OPERATION_DRAFT, useTutoringDraft } from './TutoringDraftProvider';
import {
  emptyOperationAnswers,
  reportLabels,
  validSettlementCount,
  SETTLEMENT_MIN,
  SETTLEMENT_MAX,
} from './operation';
import type { OperationAnswers, OperationPreferences, ReportFrequency } from './operation';
const presets = [
  { label: '4회차 선불', count: 4, timing: 'PREPAID' },
  { label: '4회차 후불', count: 4, timing: 'POSTPAID' },
  { label: '8회차 선불', count: 8, timing: 'PREPAID' },
  { label: '8회차 후불', count: 8, timing: 'POSTPAID' },
] as const;
type OperationForm = { draft: OperationAnswers; custom: boolean; count: string };
export function OperationScreen() {
  const { operation, setOperation, formDrafts } = useTutoringDraft();
  // [다음] 전에 뒤로 갔다 오거나 새로고침해도 고른 답이 남습니다.
  const [saved] = useState(
    () =>
      (formDrafts.get(TUTORING_OPERATION_DRAFT) as OperationForm | undefined) ??
      loadDraft<OperationForm>(TUTORING_OPERATION_DRAFT),
  );
  const { profile } = useOnboarding();
  const [draft, setDraft] = useState<OperationAnswers>(
    saved?.draft ?? operation ?? emptyOperationAnswers,
  );
  const [custom, setCustom] = useState(
    saved?.custom ??
      (operation
        ? !presets.some(
            (p) =>
              p.count === operation.settlementSessionCount && p.timing === operation.paymentTiming,
          )
        : false),
  );
  const [count, setCount] = useState(
    saved?.count ?? (operation ? String(operation.settlementSessionCount) : ''),
  );
  useEffect(() => {
    formDrafts.set(TUTORING_OPERATION_DRAFT, { draft, custom, count });
    saveDraft(TUTORING_OPERATION_DRAFT, { draft, custom, count });
  }, [formDrafts, draft, custom, count]);
  const [modal, setModal] = useState(false);
  const countInvalid = custom && count !== '' && !validSettlementCount(count);
  const settlementDone = custom
    ? validSettlementCount(count) && draft.paymentTiming !== null
    : draft.settlementSessionCount !== null && draft.paymentTiming !== null;
  const complete =
    draft.reportFrequency !== null && settlementDone && draft.homeworkReminder !== null;
  const value: OperationPreferences | null =
    complete && draft.reportFrequency && draft.paymentTiming && draft.homeworkReminder !== null
      ? {
          reportFrequency: draft.reportFrequency,
          settlementSessionCount: custom ? Number(count) : (draft.settlementSessionCount as number),
          paymentTiming: draft.paymentTiming,
          homeworkReminder: draft.homeworkReminder,
        }
      : null;

  function skip() {
    setOperation(null);
    router.push('/tutoring/student');
  }
  function confirm() {
    if (!value) return;
    setOperation(value);
    setModal(false);
    router.push('/tutoring/student');
  }
  return (
    <>
      <TutoringFormLayout
        step={1}
        canProceed={complete}
        submitting={false}
        onNext={() => complete && setModal(true)}
        beforeAction={<ListFooter accessibilityLabel="운영 방식 건너뛰기" onPress={skip} />}
      >
        <View style={s.intro}>
          <Text role="heading" style={s.title}>
            운영 방식을 알려 주세요
          </Text>
          <Text style={s.description}>
            답에 맞춰 기본 설정을 채워 둘게요. 나중에 바꿀 수 있어요
          </Text>
        </View>
        <View>
          <Text style={s.label}>학부모님께 근황을 얼마나 자주 보낼까요?</Text>
          <View role="radiogroup" accessibilityLabel="학부모 근황 주기" style={s.choices}>
            {(Object.keys(reportLabels) as ReportFrequency[]).map((frequency) => (
              <Choice
                key={frequency}
                label={reportLabels[frequency]}
                selected={draft.reportFrequency === frequency}
                onPress={() => setDraft({ ...draft, reportFrequency: frequency })}
              />
            ))}
          </View>
        </View>
        <View>
          <Text style={s.label}>정산은 몇 회차마다, 언제 받나요?</Text>
          <View role="radiogroup" accessibilityLabel="정산 조건" style={s.chips}>
            {presets.map((preset) => (
              <Chip
                key={preset.label}
                label={preset.label}
                muted
                role="radio"
                selected={
                  !custom &&
                  draft.settlementSessionCount === preset.count &&
                  draft.paymentTiming === preset.timing
                }
                onPress={() => {
                  setCustom(false);
                  setDraft({
                    ...draft,
                    settlementSessionCount: preset.count,
                    paymentTiming: preset.timing,
                  });
                  setCount(String(preset.count));
                }}
              />
            ))}
            <Chip
              label="직접 정하기"
              muted
              role="radio"
              selected={custom}
              onPress={() => {
                setCustom(true);
                setDraft({ ...draft, paymentTiming: null });
              }}
            />
          </View>
          {custom && (
            <View style={s.custom}>
              <TextInput
                accessibilityLabel="직접 정산 회차"
                value={count}
                keyboardType="number-pad"
                placeholder={`${SETTLEMENT_MIN}~${SETTLEMENT_MAX}회`}
                onChangeText={setCount}
                errorMessage={
                  countInvalid
                    ? `${SETTLEMENT_MIN}~${SETTLEMENT_MAX}회 사이의 정수를 입력해 주세요.`
                    : undefined
                }
              />
              <View role="radiogroup" accessibilityLabel="직접 정산 시점" style={s.chips}>
                {(['PREPAID', 'POSTPAID'] as const).map((timing) => (
                  <Chip
                    key={timing}
                    label={timing === 'PREPAID' ? '선불' : '후불'}
                    muted
                    role="radio"
                    selected={draft.paymentTiming === timing}
                    onPress={() => setDraft({ ...draft, paymentTiming: timing })}
                  />
                ))}
              </View>
            </View>
          )}
        </View>
        <View>
          <Text style={s.label}>학생에게 숙제 알림을 보낼까요?</Text>
          <View role="radiogroup" accessibilityLabel="학생 숙제 알림" style={s.choices}>
            <Choice
              label="보내기"
              selected={draft.homeworkReminder === true}
              onPress={() => setDraft({ ...draft, homeworkReminder: true })}
            />
            <Choice
              label="안보내기"
              selected={draft.homeworkReminder === false}
              onPress={() => setDraft({ ...draft, homeworkReminder: false })}
            />
          </View>
        </View>
      </TutoringFormLayout>
      {modal && value && (
        <OperationTypeModal
          value={value}
          teacherName={profile.name}
          onClose={() => setModal(false)}
          onConfirm={confirm}
        />
      )}
    </>
  );
}
function Choice({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      role="radio"
      aria-checked={selected}
      accessibilityLabel={label}
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={[s.choice, selected && s.choiceSelected]}
    >
      <Text style={[s.choiceText, selected && s.choiceTextSelected]}>{label}</Text>
    </Pressable>
  );
}
const s = StyleSheet.create({
  intro: { gap: gap[4], paddingVertical: padding[12] },
  title: { ...typography.heading[1].bold, lineHeight: 26, color: semantic.text.default.neutral },
  description: { ...typography.body[5].medium, color: semantic.text.default.weak },
  label: {
    ...typography.body[5].semiBold,
    color: semantic.text.default.neutral,
    paddingHorizontal: padding[4],
    marginBottom: gap[8],
  },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: gap[4] },
  choice: {
    paddingHorizontal: padding[16],
    paddingVertical: padding[12],
    borderWidth: 1,
    borderColor: semantic.border.default,
    borderRadius: radius.medium,
    backgroundColor: semantic.surface.default,
    alignItems: 'center',
    justifyContent: 'center',
  },
  choiceSelected: {
    borderColor: semantic.border.focused,
    backgroundColor: semantic.surface.focused,
  },
  choiceText: { ...typography.body[3].medium, lineHeight: 20, color: semantic.text.default.weak },
  choiceTextSelected: { color: semantic.text.brand.assistive },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: gap[8] },
  custom: { marginTop: gap[12], gap: gap[8] },
});
