import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ActionButton } from '@/components/ActionButton';
import { BottomSheet, useBottomSheet } from '@/components/BottomSheet';
import { Choices } from './Choices';
import { s } from './styles';
import { useSubmission } from './useSubmission';
import type {
  CancellationReason,
  CancellationResult,
  LessonContext,
  SaveCancellation,
} from './types';
type Props = {
  lesson: LessonContext;
  blockedMessage?: string;
  errorMessage?: string;
  onClose: () => void;
  onSave: SaveCancellation;
  onComplete: (result: CancellationResult) => void;
};
export function CancellationSheet({
  lesson,
  onClose,
  onSave,
  onComplete,
  blockedMessage,
  errorMessage,
}: Props) {
  const [reason, setReason] = useState<CancellationReason | null>(null);
  const submit = useSubmission();
  const insets = useSafeAreaInsets();
  const sheet = useBottomSheet();
  function save() {
    if (!reason || submit.pending || blockedMessage) return;
    const input = { lessonId: lesson.lessonId, reason };
    void submit.run(
      (signal) => onSave(input, signal),
      (result) => sheet.close(() => onComplete(result)),
    );
  }
  return (
    <BottomSheet
      sheet={sheet}
      accessibilityLabel="휴강으로 기록할까요?"
      dismissLabel="휴강 시트 닫기"
      dismissDisabled={submit.pending}
      onDismiss={() => sheet.close(onClose)}
      style={s.sheet}
    >
      <View style={s.handle} />
      <ScrollView contentContainerStyle={s.sheetContent} keyboardShouldPersistTaps="handled">
        <Text role="heading" style={s.sheetTitle}>
          휴강으로 기록할까요?
        </Text>
        <Text style={s.sheetDescription}>
          회차로 인정되는 경우는 '학생 당일 취소'이면서 휴강 정책이{'\n'}
          '인정'일 때뿐이에요. {lesson.studentName} 학생의 정책은{' '}
          {lesson.sameDayCancellationCounts ? '인정' : '미인정'}
          입니다.
        </Text>
        <View style={s.reasonGrid}>
          <Choices
            label="학생 취소 사유"
            options={['학생 당일 취소', '학생 사전 취소'] as const}
            value={reason === '학생 당일 취소' || reason === '학생 사전 취소' ? reason : null}
            disabled={submit.pending}
            onChange={setReason}
          />
          <Choices
            label="기타 휴강 사유"
            options={['선생님 사정', '공휴일'] as const}
            value={reason === '선생님 사정' || reason === '공휴일' ? reason : null}
            disabled={submit.pending}
            onChange={setReason}
          />
        </View>
        {(submit.error || blockedMessage) && (
          <View role="alert" style={s.sheetError}>
            <Text style={s.warning}>
              {blockedMessage ??
                errorMessage ??
                '저장하지 못했어요. 사유를 유지했으니 다시 시도해 주세요.'}
            </Text>
          </View>
        )}
      </ScrollView>
      <View style={[s.sheetActions, { paddingBottom: Math.max(insets.bottom + 24, 52) }]}>
        <ActionButton
          label={submit.error ? '다시 저장' : '완료'}
          disabled={!reason || Boolean(blockedMessage)}
          loading={submit.pending}
          onPress={save}
        />
        <ActionButton
          label="취소"
          variant="secondary"
          short
          disabled={submit.pending}
          onPress={() => sheet.close(onClose)}
        />
      </View>
    </BottomSheet>
  );
}
