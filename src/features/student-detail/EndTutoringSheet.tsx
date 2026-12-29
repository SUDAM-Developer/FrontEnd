import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { semantic } from '@/styles/colors';
import { BottomDim } from '@/components/BottomDim';
import { BottomSheet, useBottomSheet } from '@/components/BottomSheet';
import { ActionButton } from '@/components/ActionButton';
import { endTutoring, getStudentDetail } from '@/apis/studentDetail';
import { useSubmission } from '@/features/session-record/useSubmission';
import { apiMessage } from '@/hooks/useApiResource';
import { endSummary } from './model';
import type { StudentDetail } from './model';

export function EndTutoringSheet({
  detail,
  onClose,
  onReload,
  onEnded,
}: {
  detail: StudentDetail;
  onClose: () => void;
  onReload: () => void;
  onEnded: (message: string) => void;
}) {
  const sheet = useBottomSheet(),
    insets = useSafeAreaInsets(),
    submission = useSubmission();
  const [uncertain, setUncertain] = useState(false);
  const [error, setError] = useState('');
  const preview = detail.endPreview;
  if (!preview) return null;
  function close() {
    if (!submission.pending) sheet.close(uncertain ? onReload : onClose);
  }
  function end(createFinalReport: boolean) {
    if (!preview || uncertain || submission.pending) return;
    setError('');
    void submission.run(
      async (signal) => {
        try {
          const latest = await getStudentDetail(String(detail.tutoringId), signal);
          if (
            latest.status !== 'ACTIVE' ||
            JSON.stringify(latest.endPreview) !== JSON.stringify(preview)
          )
            throw new Error('종료 정산 정보가 바뀌었어요. 다시 불러온 뒤 확인해 주세요.');
          setUncertain(true);
          await endTutoring(String(detail.tutoringId), createFinalReport, signal);
        } catch (e) {
          if (!signal.aborted) setError(apiMessage(e));
          throw e;
        }
      },
      () => {
        const message =
          preview.paymentTiming === 'PREPAID' && preview.prepaidPaid
            ? `${detail.student.name} 학생 수업을 종료했어요 · 남은 ${Math.max(0, preview.settlementSessionCount - preview.recognizedCount)}회 ${preview.refundableAmount.toLocaleString('ko-KR')}원은 직접 돌려드려요`
            : `${detail.student.name} 학생 수업을 종료했어요 · 마지막 교육비 ${preview.finalAmount.toLocaleString('ko-KR')}원${createFinalReport ? ' · 마지막 리포트를 생성했어요' : ''}`;
        sheet.close(() => onEnded(message));
      },
    );
  }
  return (
    <BottomSheet
      sheet={sheet}
      accessibilityLabel="수업 종료"
      dismissLabel="수업 종료 닫기"
      onDismiss={close}
      dismissDisabled={submission.pending}
      busy={submission.pending}
      style={[s.sheet, { paddingBottom: Math.max(24, insets.bottom) }]}
    >
      <View style={s.handle} />
      <ScrollView contentContainerStyle={s.content} style={{ flex: 1 }}>
        <Text role="heading" style={s.title}>
          {detail.student.name} 학생 수업을 종료할까요?
        </Text>
        <Text style={s.description}>
          {endSummary(preview)} 학생과 기록은 종료 목록에 보관됩니다.
        </Text>
        {preview.recognizedCount === 0 && (
          <Text style={s.description}>기록된 회차가 없어 마지막 리포트 없이 종료할 수 있어요.</Text>
        )}
        {error && (
          <Text role="alert" style={s.error}>
            {error}
            {uncertain ? ' 다시 종료하지 말고 학생 상세에서 종료 여부를 확인해 주세요.' : ''}
          </Text>
        )}
      </ScrollView>
      <View style={s.actions}>
        <BottomDim color={semantic.surface.subtle} />
        {uncertain && submission.error ? (
          <ActionButton label="종료 상태 다시 확인" onPress={() => sheet.close(onReload)} />
        ) : (
          <>
            <ActionButton
              label="마지막 리포트와 함께 종료"
              disabled={submission.pending || uncertain || preview.recognizedCount === 0}
              loading={submission.pending}
              onPress={() => end(true)}
            />
            <ActionButton
              label="리포트 없이 종료"
              variant="secondary"
              disabled={submission.pending || uncertain}
              onPress={() => end(false)}
            />
          </>
        )}
        <ActionButton label="취소" variant="cancel" disabled={submission.pending} onPress={close} />
      </View>
    </BottomSheet>
  );
}
const s = StyleSheet.create({
  sheet: {
    width: '100%',
    maxWidth: 440,
    height: 408,
    maxHeight: '95%',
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
  content: { paddingHorizontal: 24, gap: 12, paddingBottom: 12 },
  title: { fontSize: 20, lineHeight: 28, fontWeight: '700', color: '#2D303D' },
  description: { fontSize: 14, lineHeight: 18, color: '#8B8F99' },
  actions: { paddingTop: 20, paddingHorizontal: 24, gap: 12 },
  error: { fontSize: 12, lineHeight: 18, color: '#C43434' },
});
