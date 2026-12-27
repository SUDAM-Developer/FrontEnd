import { useCallback, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { BottomSheet, useBottomSheet } from '@/components/BottomSheet';
import { Chip } from '@/components/Chip';
import { s } from '@/features/makeup/styles';
import { semantic } from '@/styles/colors';
import { gap, padding } from '@/styles/measurement';
import { typography } from '@/styles/typography';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  TimeChangeNotSubmittedError,
  getTimeChangeOptions,
  requestTimeChange,
  timeChangeOutcome,
  timeChangeUncertain,
} from '@/apis/timeChanges';
import { ActionButton } from '@/components/ActionButton';
import { ApiState } from '@/components/ApiState';
import { useApiResource } from '@/hooks/useApiResource';
import { useSubmission } from '@/features/session-record/useSubmission';
import { useKakaoShare } from '@/features/sharing/useKakaoShare';
import { prepareKakaoShare } from '@/utils/kakaoShare';
import { lessonKey, readRecovery, saveRecovery } from './recovery';
import { useLessonMutation } from './useLessonMutation';
import type { LessonRef } from './model';
import type { TimeChange } from './timeChangeModel';
export function LiveTimeChange({
  tutoringId,
  reference,
  studentName,
  onClose,
  onApplied,
}: {
  tutoringId: number;
  reference: LessonRef;
  studentName: string;
  onClose: () => void;
  /** 카카오톡으로 알리고 시간 변경까지 반영한 뒤 */
  onApplied: () => void;
}) {
  const insets = useSafeAreaInsets();
  const sheet = useBottomSheet();
  const referenceKey = JSON.stringify(reference);
  const stableReference = useMemo(() => JSON.parse(referenceKey) as LessonRef, [referenceKey]);
  const key = `time-change:${lessonKey(tutoringId, reference)}`;
  const mutation = useLessonMutation(key),
    submission = useSubmission(),
    sharing = useKakaoShare();
  const { state, retry } = useApiResource(
    useCallback(
      (signal) => getTimeChangeOptions(tutoringId, stableReference, signal),
      [tutoringId, stableReference],
    ),
  );
  const [selected, setSelected] = useState('');
  // 이미 반영한 요청은 보여 주지 않고 시간 고르기부터 다시 시작합니다.
  const [saved, setSaved] = useState<TimeChange | null>(() => {
    const recovered = readRecovery<TimeChange>(key);
    if (!recovered || timeChangeOutcome(recovered.timeChangeId)?.status === 'APPLIED') return null;
    return recovered;
  });
  const [message, setMessage] = useState('');
  const [sharingBusy, setSharingBusy] = useState(false);
  const uncertain = saved && timeChangeUncertain(saved.timeChangeId);
  const blocked = submission.pending || sharingBusy;
  async function send() {
    if (!saved || blocked || uncertain) return;
    setSharingBusy(true);
    setMessage('');
    try {
      await sharing.share({ kind: 'TIME_CHANGE', sourceId: saved.timeChangeId, tutoringId });
      sheet.close(onApplied);
    } catch {
      setMessage(
        timeChangeUncertain(saved.timeChangeId)
          ? '반영 결과를 확인하지 못했어요. 다시 보내거나 반영하지 말고 일정을 확인해 주세요.'
          : '아직 수업 시간을 바꾸지 않았어요. 실제 발송 여부는 카카오톡에서 확인해 주세요.',
      );
    } finally {
      setSharingBusy(false);
    }
  }
  const date = saved?.date ?? (state.status === 'ready' ? state.data.date : null);
  const dayLabel = date
    ? (() => {
        const d = new Date(`${date}T00:00:00Z`);
        return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 (${'일월화수목금토'[d.getUTCDay()]})`;
      })()
    : '';
  const canPick = !saved && state.status === 'ready' && state.data.hasAcceptedParent;
  return (
    <BottomSheet
      sheet={sheet}
      accessibilityLabel={`${studentName} 수업 시간 바꾸기`}
      dismissLabel="수업 시간 바꾸기 시트 닫기"
      dismissDisabled={blocked}
      onDismiss={() => sheet.close(onClose)}
      busy={blocked}
      style={s.sheet}
    >
      <View style={s.handle} />
      <ScrollView
        style={[s.formScroll, v.bleed]}
        contentContainerStyle={v.inset}
        keyboardShouldPersistTaps="handled"
      >
        <Text role="heading" style={[s.heading, v.heading]}>
          {dayLabel} 수업 시간 바꾸기
        </Text>
        {saved ? (
          <>
            <Text style={[s.description, s.lastDescription]}>
              {saved.date} · {saved.beforeStartTime}~{saved.beforeEndTime} → {saved.afterStartTime}~
              {saved.afterEndTime}
            </Text>
            <Text role="status" style={v.note}>
              {uncertain
                ? '시간 반영 결과를 일정에서 확인해 주세요.'
                : '변경 요청을 저장했어요. 아직 수업 시간은 바뀌지 않았습니다. 카카오톡으로 보낸 뒤 보냈어요를 눌러 주세요.'}
            </Text>
          </>
        ) : state.status !== 'ready' ? (
          <ApiState
            message={state.status === 'error' ? state.message : undefined}
            onRetry={state.status === 'error' ? retry : undefined}
          />
        ) : (
          <>
            <Text style={[s.description, s.lastDescription]}>
              지금 {state.data.startTime.slice(0, 5)} 시작이에요. 바꾸면 학부모님께 카톡으로 알려요.
              회차는 그대로예요.
            </Text>
            {!state.data.hasAcceptedParent ? (
              <Text style={v.note}>학부모님이 초대를 수락하면 보낼 수 있어요.</Text>
            ) : !state.data.options.length ? (
              <Text style={v.note}>현재 변경할 수 있는 시간이 없어요.</Text>
            ) : (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={v.timeScroll}
                contentContainerStyle={v.times}
              >
                {state.data.options.map((time) => (
                  <Chip
                    key={time}
                    role="radio"
                    label={time}
                    muted
                    selected={selected === time}
                    disabled={blocked || mutation.blocked}
                    onPress={() => setSelected(time)}
                  />
                ))}
              </ScrollView>
            )}
          </>
        )}
      </ScrollView>
      {(message || mutation.message || submission.error) && (
        <Text role="alert" style={v.note}>
          {message ||
            mutation.message ||
            '시간 변경을 준비하지 못했어요. 카카오 공유 설정과 연결 상태를 확인해 주세요.'}
        </Text>
      )}
      <View style={[s.cta, { paddingBottom: Math.max(insets.bottom + 24, 52) }]}>
        {saved && !uncertain && (
          <ActionButton
            label="시간 변경 카카오톡으로 알리기"
            disabled={blocked}
            onPress={() => void send()}
          />
        )}
        {canPick && state.status === 'ready' && (
          <ActionButton
            label={selected ? `${selected}로 바꾸고 카톡으로 알리기` : '시간을 골라 주세요'}
            disabled={blocked || mutation.blocked || !state.data.options.includes(selected)}
            loading={submission.pending}
            onPress={() =>
              void submission.run(
                async (signal) => {
                  await prepareKakaoShare();
                  return mutation.run(
                    () => requestTimeChange(tutoringId, reference, selected, signal),
                    (error) => error instanceof TimeChangeNotSubmittedError,
                  );
                },
                (result) => {
                  saveRecovery(key, result);
                  if (result.sessionId)
                    saveRecovery(
                      `time-change:${lessonKey(tutoringId, { sessionId: result.sessionId })}`,
                      result,
                    );
                  setSaved(result);
                },
              )
            }
          />
        )}
        {!saved && state.status === 'ready' && (submission.error || !state.data.options.length) && (
          <ActionButton
            label="변경 가능한 시간 다시 조회"
            variant="subtle"
            disabled={blocked}
            onPress={() => {
              setSelected('');
              retry();
            }}
          />
        )}
        <ActionButton
          label={uncertain || mutation.blocked ? '일정 다시 확인하기' : '취소'}
          variant="subtle"
          disabled={blocked}
          onPress={() => sheet.close(onClose)}
        />
      </View>
      {sharing.dialog}
    </BottomSheet>
  );
}

const v = StyleSheet.create({
  heading: { color: semantic.text.default.normal },
  note: { ...typography.body[5].medium, color: semantic.text.default.neutral, marginTop: gap[12] },
  // 시간 칩 줄은 시트 양끝까지 넘겨 볼 수 있게 좌우 여백 밖으로 넓힙니다.
  bleed: { marginHorizontal: -padding[24] },
  inset: { paddingHorizontal: padding[24] },
  timeScroll: { marginTop: gap[16], marginHorizontal: -padding[24] },
  times: { flexDirection: 'row', gap: gap[12], paddingHorizontal: padding[20] },
});
