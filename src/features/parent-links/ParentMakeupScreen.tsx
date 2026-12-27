import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomDim } from '@/components/BottomDim';
import { ActionButton } from '@/components/ActionButton';
import { AppGraphic } from '@/components/AppGraphic';
import { NotificationThumbnail } from '@/components/NotificationThumbnail';
import { useSubmission } from '@/features/session-record/useSubmission';
import { makeupPhase, parentDateLabel } from './makeupModel';
import type { ParentMakeupAnswer, ParentMakeupCandidate, ParentMakeupData } from './makeupModel';
import { s } from './styles';
export function ParentMakeupScreen({
  data,
  onAnswer,
  onAnswered,
  initialSelection = null,
  cancellationReason,
  externalPending = false,
}: {
  data: ParentMakeupData;
  onAnswer: (answer: ParentMakeupAnswer, signal: AbortSignal) => Promise<ParentMakeupData>;
  onAnswered: (data: ParentMakeupData) => void;
  initialSelection?: number | 'other' | null;
  cancellationReason?: string;
  externalPending?: boolean;
}) {
  const [selected, setSelected] = useState(initialSelection);
  const submit = useSubmission();
  // 서버 응답에는 확정한 후보가 없어, 이 화면에서 고른 값만 보여 줍니다.
  const [picked, setPicked] = useState<ParentMakeupCandidate | null>(null);
  const insets = useSafeAreaInsets();
  const busy = submit.pending || externalPending;
  const phase = makeupPhase(data);
  const terminal = phase !== 'choices';
  const closed = phase === 'confirmed' || phase === 'other-requested';
  const other = selected === 'other' || phase === 'expired';
  const candidate = data.candidates.find((item) => item.index === selected && !item.isExpired);
  const canSubmit = !closed && (other || Boolean(candidate));
  function save() {
    if (!canSubmit || busy) return;
    const answer: ParentMakeupAnswer = other
      ? { choice: 'OTHER_DATE' }
      : { choice: 'CANDIDATE', candidateIndex: candidate!.index };
    const chosen = other ? null : candidate!;
    void submit.run(
      (signal) => onAnswer(answer, signal),
      (result) => {
        setPicked(chosen);
        onAnswered(result);
      },
    );
  }
  const title =
    phase === 'confirmed'
      ? picked
        ? '일정이 확정되었어요'
        : '이미 일정이 확정되었어요'
      : phase === 'expired'
        ? '후보가 모두 만료되었어요'
        : '다른 날짜를 요청했어요';
  const description =
    phase === 'confirmed'
      ? picked
        ? `${parentDateLabel(picked.date, true)} ${picked.startTime}`
        : '확정된 일정을 확인해주세요'
      : phase === 'expired'
        ? '선생님께 새 날짜를 요청해 주세요'
        : '선생님이 새 후보를 보내면 다시 선택할 수 있어요';
  return (
    <SafeAreaView edges={['top']} style={s.safe}>
      <ScrollView
        contentContainerStyle={terminal ? { paddingBottom: 24 } : s.scroll}
        style={{ flex: 1 }}
      >
        {terminal ? (
          <View style={s.terminal}>
            <AppGraphic name={phase === 'other-requested' ? 'check' : 'nothingFound'} size={100} />
            <Text role="heading" style={s.terminalTitle}>
              {title}
            </Text>
            <Text style={s.terminalDescription}>{description}</Text>
          </View>
        ) : (
          <>
            <View style={s.header}>
              <View style={s.copy}>
                <Text role="heading" style={s.title}>
                  보강 날짜를 골라 주세요
                </Text>
                <Text style={s.description}>
                  {parentDateLabel(data.canceledDate, true)} 수업이{' '}
                  {cancellationReason ? `${cancellationReason}으로 ` : ''}휴강되었어요
                </Text>
              </View>
              <NotificationThumbnail type="dayoff" size={80} />
            </View>
            <View role="radiogroup" accessibilityLabel="보강 날짜" style={s.choices}>
              {data.candidates.map((item) => (
                <Pressable
                  key={item.index}
                  role="radio"
                  aria-checked={selected === item.index}
                  aria-disabled={item.isExpired || busy || undefined}
                  accessibilityLabel={`${parentDateLabel(item.date)} ${item.startTime}${item.isExpired ? ', 만료됨' : ''}`}
                  accessibilityState={{
                    checked: selected === item.index,
                    disabled: item.isExpired || busy,
                  }}
                  disabled={item.isExpired || busy}
                  onPress={() => setSelected(item.index)}
                  style={[
                    s.choice,
                    selected === item.index && !item.isExpired && s.selected,
                    item.isExpired && s.expiredChoice,
                  ]}
                >
                  <Text
                    style={[
                      s.choiceText,
                      selected === item.index && !item.isExpired && s.selectedText,
                    ]}
                  >
                    {parentDateLabel(item.date)} {item.startTime}
                    {item.isExpired ? ' · 만료' : ''}
                  </Text>
                </Pressable>
              ))}
              <Pressable
                role="radio"
                aria-checked={selected === 'other'}
                aria-disabled={busy || undefined}
                accessibilityLabel="모두 어려워요. 다른 날짜를 요청하고 싶어요."
                accessibilityState={{ checked: selected === 'other', disabled: busy }}
                disabled={busy}
                onPress={() => setSelected('other')}
                style={[s.choice, selected === 'other' && s.selected]}
              >
                <Text style={[s.choiceText, selected === 'other' && s.selectedText]}>
                  모두 어려워요. 다른 날짜를 요청하고 싶어요.
                </Text>
              </Pressable>
            </View>
          </>
        )}
      </ScrollView>
      <View style={[s.footer, { paddingBottom: Math.max(24, insets.bottom) }]}>
        <BottomDim />
        {submit.error && !closed && (
          <Text role="alert" style={s.error}>
            선택을 저장하지 못했어요. 후보 정보를 다시 확인하고 재시도해 주세요.
          </Text>
        )}
        <ActionButton
          label={terminal || other ? '다른 날짜 요청하기' : '이 날짜로 확정하기'}
          fullWidth
          disabled={!canSubmit}
          loading={busy}
          onPress={save}
        />
      </View>
    </SafeAreaView>
  );
}
