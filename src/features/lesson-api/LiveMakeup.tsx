import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { primitive } from '@/styles/colors';
import { padding, gap } from '@/styles/measurement';
import { lessonKey, makeupResendKey, readRecovery, saveRecovery } from './recovery';
import { useKakaoShare } from '@/features/sharing/useKakaoShare';
import { useCallback, useRef, useState } from 'react';
import { useApiResource } from '@/hooks/useApiResource';
import { getTutorings } from '@/apis/tutorings';
import { createMakeup, resendMakeupCandidates } from '@/apis/lessons';
import { MakeupSheet } from '@/features/makeup/MakeupSheet';
import { ApiState } from '@/components/ApiState';
import { ActionButton } from '@/components/ActionButton';
import { Text, View } from 'react-native';
import type { LessonRef } from './model';
import { positiveId } from './model';
import { useLessonMutation } from './useLessonMutation';
import { candidateError } from '@/features/makeup/dateTime';
type Props = {
  tutoringId: number;
  reference: LessonRef;
  studentName: string;
  date: string;
  time: string;
  resendRequestId?: number;
  shareOnly?: boolean;
  parentAllowed?: boolean;
  onClose: () => void;
};
/** 넓은 화면에서도 다른 시트와 같은 폭을 씁니다. */
const sheetWidth = { width: '100%', maxWidth: 390, alignSelf: 'center' } as const;

export function LiveMakeup(props: Props) {
  const insets = useSafeAreaInsets();
  const resendId = props.resendRequestId;
  const { state, retry } = useApiResource(
    useCallback(
      async (signal: AbortSignal) =>
        resendId === undefined && props.parentAllowed === undefined
          ? getTutorings(signal)
          : { items: [] },
      [props.parentAllowed, resendId],
    ),
  );
  const recoveryKey =
    resendId === undefined ? `makeup:${lessonKey(props.tutoringId, props.reference)}` : '';
  const mutation = useLessonMutation(recoveryKey);
  const saved = useRef(false);
  const [requestId, setRequestId] = useState<number | null>(() =>
    recoveryKey ? (readRecovery<number>(recoveryKey) ?? null) : null,
  );
  const sharing = useKakaoShare();
  const shareRequestId = requestId ?? (props.shareOnly ? resendId : undefined);
  if (
    !requestId &&
    resendId === undefined &&
    props.parentAllowed === undefined &&
    state.status !== 'ready'
  )
    return (
      <View style={[sheetWidth, { padding: padding[24], backgroundColor: primitive.white[0] }]}>
        <ApiState
          message={state.status === 'error' ? state.message : undefined}
          onRetry={state.status === 'error' ? retry : undefined}
        />
        <ActionButton label="닫기" onPress={props.onClose} />
      </View>
    );
  const parentAllowed =
    resendId !== undefined ||
    (props.parentAllowed ??
      (state.status === 'ready' &&
        state.data.items.find((v) => v.tutoringId === props.tutoringId)?.parentStatus ===
          'ACCEPTED'));
  if (!requestId && !parentAllowed)
    return (
      <View
        style={[
          sheetWidth,
          { padding: padding[24], gap: gap[16], backgroundColor: primitive.white[0] },
        ]}
      >
        <Text>학부모 수신 동의를 확인할 수 없어 보강 후보를 등록할 수 없어요.</Text>
        <ActionButton label="닫기" onPress={props.onClose} />
      </View>
    );
  if (shareRequestId)
    return (
      <View
        style={[
          sheetWidth,
          {
            padding: padding[24],
            paddingBottom: padding[24] + insets.bottom,
            gap: gap[16],
            backgroundColor: primitive.white[0],
          },
        ]}
      >
        <Text role="heading">보강 후보를 저장했어요</Text>
        <Text>아래 버튼으로 카카오톡 공유 창을 열고 학부모님께 보내 주세요.</Text>
        <ActionButton
          label="학부모님께 카톡 보내기"
          onPress={() => {
            void sharing
              .share({ kind: 'MAKEUP', sourceId: shareRequestId, tutoringId: props.tutoringId })
              .then(() => {
                if (resendId !== undefined)
                  saveRecovery(makeupResendKey(props.tutoringId, resendId), false);
              })
              .catch(() => {});
          }}
        />
        <ActionButton label="닫기" variant="secondary" onPress={props.onClose} />
        {sharing.dialog}
      </View>
    );
  return (
    <MakeupSheet
      lesson={{
        id: String(props.tutoringId),
        studentName: props.studentName,
        dateLabel: props.date,
        date: props.date,
        time: props.time.slice(0, 5),
        parentConsented: parentAllowed,
        alreadyCancelled: true,
      }}
      initialStep="candidates"
      saveOnly
      errorMessage={mutation.message || undefined}
      blockedMessage={mutation.blocked ? mutation.message : undefined}
      onClose={props.onClose}
      actions={{
        registerCancellation: async () => {
          throw new Error('휴강 사유를 선택해 주세요.');
        },
        shareCandidates: async (_, candidates, signal) => {
          if (saved.current) return 'saved';
          const error = candidateError(candidates);
          if (error) throw new Error(error);
          await mutation.run(async () => {
            const slots = candidates.map(({ date, time }) => ({ date, startTime: time }));
            if (resendId !== undefined) {
              await resendMakeupCandidates(props.tutoringId, resendId, slots, signal);
              saveRecovery(makeupResendKey(props.tutoringId, resendId), true);
              saved.current = true;
              setRequestId(resendId);
              return;
            }
            const result = await createMakeup(props.tutoringId, props.reference, slots, signal);
            if (!positiveId(result.makeupRequestId) || !positiveId(result.canceledSessionId))
              throw new Error('보강 등록 결과를 확인해 주세요.');
            saved.current = true;
            saveRecovery(recoveryKey, result.makeupRequestId);
            saveRecovery(
              `makeup:${lessonKey(props.tutoringId, { sessionId: result.canceledSessionId })}`,
              result.makeupRequestId,
            );
            setRequestId(result.makeupRequestId);
          });
          return 'saved';
        },
      }}
    />
  );
}
