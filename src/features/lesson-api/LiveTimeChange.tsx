import { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Toast } from '@/components/Toast';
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
}: {
  tutoringId: number;
  reference: LessonRef;
  studentName: string;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const [toast, setToast] = useState('');
  const hideToast = useCallback(() => setToast(''), []);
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
  const [saved, setSaved] = useState<TimeChange | null>(
    () => readRecovery<TimeChange>(key) ?? null,
  );
  const [message, setMessage] = useState('');
  const [sharingBusy, setSharingBusy] = useState(false);
  const [applied, setApplied] = useState(false);
  const uncertain = saved && timeChangeUncertain(saved.timeChangeId);
  const done = applied || (saved && timeChangeOutcome(saved.timeChangeId)?.status === 'APPLIED');
  const blocked = submission.pending || sharingBusy;
  async function send() {
    if (!saved || blocked || uncertain || done) return;
    setSharingBusy(true);
    setMessage('');
    try {
      await sharing.share({ kind: 'TIME_CHANGE', sourceId: saved.timeChangeId, tutoringId });
      setApplied(true);
      setToast('수업 시간을 바꿨어요 · 학부모님께 알렸어요');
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
  return (
    <View
      role="dialog"
      accessibilityLabel={`${studentName} 수업 시간 바꾸기`}
      style={[s.sheet, { paddingBottom: Math.max(24, insets.bottom) }]}
    >
      <View style={s.handle} />
      <ScrollView contentContainerStyle={s.content}>
        <Text role="heading" style={s.title}>
          {dayLabel} 수업 시간 바꾸기
        </Text>

        {saved ? (
          <>
            <Text style={s.text}>
              {saved.date} · {saved.beforeStartTime}~{saved.beforeEndTime} → {saved.afterStartTime}~
              {saved.afterEndTime}
            </Text>
            <Text role="status" style={s.note}>
              {done
                ? '수업 시간 변경을 반영했어요.'
                : uncertain
                  ? '시간 반영 결과를 일정에서 확인해 주세요.'
                  : '변경 요청을 저장했어요. 아직 수업 시간은 바뀌지 않았습니다. 카카오톡으로 보낸 뒤 보냈어요를 눌러 주세요.'}
            </Text>
            {done && (
              <ActionButton
                label="다른 시간으로 변경"
                variant="secondary"
                disabled={blocked}
                onPress={() => {
                  saveRecovery(key, null);
                  setSaved(null);
                  setApplied(false);
                  setSelected('');
                  retry();
                }}
              />
            )}
            {!done && !uncertain && (
              <ActionButton
                label="시간 변경 카카오톡으로 알리기"
                disabled={blocked}
                onPress={() => void send()}
              />
            )}
          </>
        ) : state.status !== 'ready' ? (
          <ApiState
            message={state.status === 'error' ? state.message : undefined}
            onRetry={state.status === 'error' ? retry : undefined}
          />
        ) : (
          <>
            <Text style={s.text}>
              지금 {state.data.startTime.slice(0, 5)} 시작이에요. 바꾸면 학부모님께 카톡으로 알려요.
              회차는 그대로예요.
            </Text>
            {!state.data.hasAcceptedParent ? (
              <Text style={s.note}>학부모님이 초대를 수락하면 보낼 수 있어요.</Text>
            ) : (
              <>
                {!state.data.options.length && (
                  <Text style={s.note}>현재 변경할 수 있는 시간이 없어요.</Text>
                )}
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={s.times}
                >
                  {state.data.options.map((time) => (
                    <Pressable
                      key={time}
                      role="radio"
                      aria-checked={selected === time}
                      accessibilityLabel={time}
                      disabled={blocked || mutation.blocked}
                      onPress={() => setSelected(time)}
                      style={[s.time, selected === time && s.timeSelected]}
                    >
                      <Text style={[s.timeText, selected === time && s.timeTextSelected]}>
                        {time}
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>
                <ActionButton
                  label={selected ? `${selected}로 바꾸고 알리기` : '시간을 골라 주세요'}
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
              </>
            )}
            {(submission.error || !state.data.options.length) && (
              <ActionButton
                label="변경 가능한 시간 다시 조회"
                variant="secondary"
                disabled={blocked}
                onPress={() => {
                  setSelected('');
                  retry();
                }}
              />
            )}
          </>
        )}
        {(message || mutation.message || submission.error) && (
          <Text role="alert" style={s.note}>
            {message ||
              mutation.message ||
              '시간 변경을 준비하지 못했어요. 카카오 공유 설정과 연결 상태를 확인해 주세요.'}
          </Text>
        )}
        <ActionButton
          label={done || uncertain || mutation.blocked ? '일정 다시 확인하기' : '취소'}
          variant="secondary"
          disabled={blocked}
          onPress={onClose}
        />
      </ScrollView>
      {sharing.dialog}
      {toast && <Toast message={toast} onHide={hideToast} />}
    </View>
  );
}

const s = StyleSheet.create({
  sheet: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
    height: 364,
    maxHeight: '100%',
    backgroundColor: '#FBFBFF',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  handle: {
    width: 56,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E8EBF3',
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 24,
  },
  content: { paddingHorizontal: 24, gap: 12, paddingBottom: 8 },
  title: { fontSize: 20, fontWeight: '700', lineHeight: 28, color: '#2D303D' },
  student: { fontSize: 12, color: '#8B8F99' },
  text: { fontSize: 14, lineHeight: 20, color: '#8B8F99' },
  note: { fontSize: 13, lineHeight: 19, color: '#575A67' },
  times: { flexDirection: 'row', gap: 12, paddingVertical: 4 },
  time: {
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#E8EBF3',
    backgroundColor: '#F6F7FB',
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  timeSelected: { borderColor: '#0075FF', backgroundColor: '#E5F3FF' },
  timeText: { fontSize: 14, lineHeight: 20, color: '#8B8F99' },
  timeTextSelected: { color: '#0075FF' },
});
