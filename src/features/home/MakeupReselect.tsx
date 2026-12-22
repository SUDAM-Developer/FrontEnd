import { useCallback, useEffect } from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import { getStudentDetail } from '@/apis/studentDetail';
import { ActionButton } from '@/components/ActionButton';
import { ApiState } from '@/components/ApiState';
import { LiveMakeup } from '@/features/lesson-api/LiveMakeup';
import { todayInSeoul } from '@/features/schedule/dates';
import { useApiResource } from '@/hooks/useApiResource';
import { semantic } from '@/styles/colors';
import { gap, padding, radius } from '@/styles/measurement';
import { canReselectMakeup } from './makeupReselectModel';

type Props = {
  tutoringId: number;
  requestId: number;
  onClose: () => void;
  /** 다시 고를 보강이 아니면 학생 상세에서 확인합니다. */
  onFallback: () => void;
};

export function MakeupReselect({ tutoringId, requestId, onClose, onFallback }: Props) {
  const { state, retry } = useApiResource(
    useCallback(
      (signal: AbortSignal) => getStudentDetail(String(tutoringId), signal),
      [tutoringId],
    ),
  );
  const reselect = state.status === 'ready' && canReselectMakeup(state.data, requestId);
  const fallback = state.status === 'ready' && !reselect;
  useEffect(() => {
    if (fallback) onFallback();
  }, [fallback, onFallback]);
  if (state.status === 'ready' && reselect)
    return (
      <LiveMakeup
        reselect
        resendRequestId={requestId}
        tutoringId={tutoringId}
        studentName={state.data.student.name}
        date={todayInSeoul()}
        time=""
        onClose={onClose}
      />
    );
  if (fallback) return null;
  return (
    <Modal transparent visible animationType="fade" onRequestClose={onClose}>
      <View style={s.overlay}>
        <View style={s.panel}>
          <ApiState
            message={state.status === 'error' ? state.message : undefined}
            onRetry={state.status === 'error' ? retry : undefined}
          />
          <ActionButton label="닫기" variant="secondary" onPress={onClose} />
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: padding[24],
    backgroundColor: semantic.surface.scrim,
  },
  panel: {
    width: '100%',
    maxWidth: 342,
    gap: gap[16],
    padding: padding[24],
    backgroundColor: semantic.surface.input,
    borderRadius: radius.large,
  },
});
