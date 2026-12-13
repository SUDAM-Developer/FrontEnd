import { useKakaoShare } from '@/features/sharing/useKakaoShare';
import { useCallback, useRef, useState } from 'react';
import { useApiResource } from '@/hooks/useApiResource';
import { getTutorings } from '@/apis/tutorings';
import { createMakeup } from '@/apis/lessons';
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
  parentAllowed?: boolean;
  onClose: () => void;
};
export function LiveMakeup(props: Props) {
  const { state, retry } = useApiResource(
    useCallback((signal: AbortSignal) => getTutorings(signal), []),
  );
  const mutation = useLessonMutation();
  const saved = useRef(false);
  const [requestId, setRequestId] = useState<number | null>(null);
  const sharing = useKakaoShare();
  if (state.status !== 'ready')
    return (
      <View style={{ padding: 24 }}>
        <ApiState
          message={state.status === 'error' ? state.message : undefined}
          onRetry={state.status === 'error' ? retry : undefined}
        />
        <ActionButton label="닫기" onPress={props.onClose} />
      </View>
    );
  const parentAllowed =
    props.parentAllowed ??
    state.data.items.find((v) => v.tutoringId === props.tutoringId)?.parentStatus === 'ACCEPTED';
  if (!parentAllowed)
    return (
      <View style={{ padding: 24, gap: 16 }}>
        <Text>학부모 수신 동의를 확인할 수 없어 보강 후보를 등록할 수 없어요.</Text>
        <ActionButton label="닫기" onPress={props.onClose} />
      </View>
    );
  if (requestId)
    return (
      <View style={{ padding: 24, gap: 16, backgroundColor: '#fff' }}>
        <Text role="heading">보강 후보를 저장했어요</Text>
        <Text>아래 버튼으로 카카오톡 공유 창을 열고 학부모님께 보내 주세요.</Text>
        <ActionButton
          label="학부모님께 카톡 보내기"
          onPress={() => {
            void sharing
              .share({ kind: 'MAKEUP', sourceId: requestId, tutoringId: props.tutoringId })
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
            const result = await createMakeup(
              props.tutoringId,
              props.reference,
              candidates.map((v) => ({ date: v.date, startTime: v.time })),
              signal,
            );
            if (!positiveId(result.makeupRequestId) || !positiveId(result.canceledSessionId))
              throw new Error('보강 등록 결과를 확인해 주세요.');
            saved.current = true;
            setRequestId(result.makeupRequestId);
          });
          return 'saved';
        },
      }}
    />
  );
}
