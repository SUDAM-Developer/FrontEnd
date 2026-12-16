import { useCallback, useMemo, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import {
  TimeChangeNotSubmittedError,
  getTimeChangeOptions,
  requestTimeChange,
  timeChangeOutcome,
  timeChangeUncertain,
} from '@/apis/timeChanges';
import { ActionButton } from '@/components/ActionButton';
import { ApiState } from '@/components/ApiState';
import { Chip } from '@/components/Chip';
import { useApiResource } from '@/hooks/useApiResource';
import { useSubmission } from '@/features/session-record/useSubmission';
import { useKakaoShare } from '@/features/sharing/useKakaoShare';
import { prepareKakaoShare } from '@/utils/kakaoShare';
import { lessonKey, readRecovery, saveRecovery } from './recovery';
import { useLessonMutation } from './useLessonMutation';
import type { LessonRef } from './model';
import type { TimeChange } from './timeChangeModel';
import { publicStyles as s } from '@/features/parent-links/PublicSections';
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
  return (
    <View style={{ backgroundColor: '#fff', maxHeight: '100%' }}>
      <ScrollView contentContainerStyle={s.content}>
        <Text role="heading" style={s.title}>
          수업 시간 변경
        </Text>
        <Text style={s.text}>{studentName}</Text>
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
              {state.data.date} · 현재 {state.data.startTime}~{state.data.endTime}
            </Text>
            {!state.data.hasAcceptedParent ? (
              <Text style={s.note}>학부모님이 초대를 수락하면 보낼 수 있어요.</Text>
            ) : (
              <>
                <Text style={s.text}>
                  시작 시간을 골라 주세요. 수업 길이는 유지되고 회차·정산에는 영향이 없어요.
                </Text>
                {!state.data.options.length && (
                  <Text style={s.note}>현재 변경할 수 있는 시간이 없어요.</Text>
                )}
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {state.data.options.map((time) => (
                    <Chip
                      key={time}
                      role="radio"
                      label={time}
                      selected={selected === time}
                      disabled={blocked || mutation.blocked}
                      onPress={() => setSelected(time)}
                    />
                  ))}
                </View>
                <ActionButton
                  label="시간 변경 요청 준비"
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
            <ActionButton
              label="변경 가능한 시간 다시 조회"
              variant="secondary"
              disabled={blocked}
              onPress={() => {
                setSelected('');
                retry();
              }}
            />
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
          label={done || uncertain || mutation.blocked ? '일정 다시 확인하기' : '시간 변경 닫기'}
          variant="secondary"
          disabled={blocked}
          onPress={onClose}
        />
      </ScrollView>
      {sharing.dialog}
    </View>
  );
}
