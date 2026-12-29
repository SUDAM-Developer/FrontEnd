import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ActionButton } from '@/components/ActionButton';
import { BottomSheet, useBottomSheet } from '@/components/BottomSheet';
import { Toast } from '@/components/Toast';
import { getTutorings, getTutoringRecipients } from '@/apis/tutorings';
import type { ScheduleLesson } from '@/apis/schedules';
import { useApiResource } from '@/hooks/useApiResource';
import { semantic } from '@/styles/colors';
import { radius } from '@/styles/measurement';
import { typography } from '@/styles/typography';
import { s } from '@/features/makeup/styles';
import { coordinationBlockReasons } from './coordinationModel';
import { dateLabel } from './dates';

type Props = {
  studentName: string;
  date: string;
  makeupBlockedReason: string | null;
  timeBlockedReason: string | null;
  onMakeup: () => void;
  onChangeTime: () => void;
  onClose: () => void;
};

type LiveProps = Pick<Props, 'onMakeup' | 'onChangeTime' | 'onClose'> & { lesson: ScheduleLesson };

/** 보강과 시간 변경의 조건이 다르므로 각각 서버에서 확인합니다.
 * 초대 대기 중 링크도 시간 변경 요청/공유는 가능하므로 ACCEPTED만 요구하지 않습니다.
 */
export function LiveLessonAdjustSheet({ lesson, ...actions }: LiveProps) {
  const { tutoringId } = lesson;
  const { state: consent } = useApiResource(
    useCallback(
      async (signal: AbortSignal) => {
        const { items } = await getTutorings(signal);
        const item = items.find((value) => value.tutoringId === tutoringId);
        return item ? item.parentStatus === 'ACCEPTED' : null;
      },
      [tutoringId],
    ),
  );
  const { state: recipients } = useApiResource(
    useCallback(
      async (signal: AbortSignal) => {
        return (await getTutoringRecipients(tutoringId, signal)).length > 0;
      },
      [tutoringId],
    ),
  );
  const reasons = coordinationBlockReasons({
    parentAccepted:
      consent.status === 'ready' ? consent.data : consent.status === 'error' ? null : undefined,
    hasRecipient:
      recipients.status === 'ready'
        ? recipients.data
        : recipients.status === 'error'
          ? null
          : undefined,
    canChangeTime: lesson.status === 'SCHEDULED' && !lesson.hasRecord,
  });
  return (
    <LessonAdjustSheet
      studentName={lesson.studentName}
      date={lesson.date}
      makeupBlockedReason={reasons.makeup}
      timeBlockedReason={reasons.time}
      {...actions}
    />
  );
}

/** 회색 버튼을 누르면 사유만 알리고 절대 다음 단계/저장으로 이동하지 않습니다. */
export function LessonAdjustSheet({
  studentName,
  date,
  makeupBlockedReason,
  timeBlockedReason,
  onMakeup,
  onChangeTime,
  onClose,
}: Props) {
  const sheet = useBottomSheet();
  const insets = useSafeAreaInsets();
  const [toast, setToast] = useState<{ message: string; revision: number } | null>(null);
  const hideToast = useCallback(() => setToast(null), []);
  const explain = (message: string) =>
    setToast((current) => ({ message, revision: (current?.revision ?? 0) + 1 }));
  return (
    <BottomSheet
      sheet={sheet}
      accessibilityLabel="수업 조율"
      dismissLabel="수업 조율 시트 닫기"
      onDismiss={() => sheet.close(onClose)}
      style={s.sheet}
    >
      {toast && (
        <Toast
          key={toast.revision}
          message={toast.message}
          tone="dark"
          onHide={hideToast}
          style={styles.toast}
        />
      )}
      <View style={s.handle} />
      <Text role="heading" style={s.heading}>
        {dateLabel(date)} {studentName} 수업
      </Text>
      <Text style={[s.description, s.lastDescription]}>
        휴강하면 보강 날짜를 학부모님께 물어볼 수 있어요.
      </Text>
      <View style={[s.cta, { paddingBottom: Math.max(insets.bottom + 24, 52) }]}>
        <Choice
          label="휴강하고 보강 날짜 받기"
          reason={makeupBlockedReason}
          onAction={onMakeup}
          explain={explain}
        />
        <Choice
          label="시간만 바꾸기"
          secondary
          reason={timeBlockedReason}
          onAction={onChangeTime}
          explain={explain}
        />
      </View>
    </BottomSheet>
  );
}

function Choice({
  label,
  reason,
  secondary,
  onAction,
  explain,
}: {
  label: string;
  reason: string | null;
  secondary?: boolean;
  onAction: () => void;
  explain: (message: string) => void;
}) {
  if (!reason)
    return (
      <ActionButton
        label={label}
        variant={secondary ? 'secondary' : 'primary'}
        onPress={onAction}
      />
    );
  return (
    <Pressable
      role="button"
      accessibilityLabel={label}
      accessibilityHint={reason}
      onPress={() => explain(reason)}
      style={styles.unavailable}
    >
      <Text style={styles.unavailableLabel}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  toast: { bottom: '100%', marginBottom: 16, zIndex: 1 },
  unavailable: {
    width: '100%',
    height: 56,
    borderRadius: radius.small,
    backgroundColor: semantic.action.disabled,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unavailableLabel: {
    ...typography.body[1].bold,
    color: semantic.text.default.weak,
    textAlign: 'center',
  },
});
