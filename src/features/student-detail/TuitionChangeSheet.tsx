import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { semantic } from '@/styles/colors';
import { BottomDim } from '@/components/BottomDim';
import { BottomSheet, useBottomSheet } from '@/components/BottomSheet';
import { ActionButton } from '@/components/ActionButton';
import { changeTuition, getStudentDetail } from '@/apis/studentDetail';
import { useSubmission } from '@/features/session-record/useSubmission';
import { tuitionValue } from './model';
import type { StudentDetail, ScheduledPolicy } from './model';
export function TuitionChangeSheet({
  detail,
  onClose,
  onSaved,
  onReload,
}: {
  detail: StudentDetail;
  onClose: () => void;
  onSaved: (value: ScheduledPolicy) => void;
  onReload: () => void;
}) {
  const sheet = useBottomSheet(),
    insets = useSafeAreaInsets(),
    submission = useSubmission();
  const [value, setValue] = useState(
    String(detail.scheduledPolicy?.tuitionFee ?? detail.currentPolicy.tuitionFee),
  );
  const [error, setError] = useState('');
  const [touched, setTouched] = useState(false);
  const [uncertain, setUncertain] = useState(false);
  let valid = false;
  let outOfRange = false;
  try {
    valid =
      tuitionValue(value) !==
      (detail.scheduledPolicy?.tuitionFee ?? detail.currentPolicy.tuitionFee);
  } catch {
    outOfRange = value.length > 0;
  }
  // 과외 만들기처럼 입력칸을 벗어난 뒤에 안내합니다.
  const rangeError = touched && outOfRange;
  const date = detail.scheduledPolicy?.effectiveFromDate;
  function save() {
    if (!valid || submission.pending || uncertain) return;
    setError('');
    void submission
      .run(
        async (signal) => {
          const latest = await getStudentDetail(String(detail.tutoringId), signal);
          if (
            latest.status !== 'ACTIVE' ||
            latest.currentPolicy.policyId !== detail.currentPolicy.policyId ||
            latest.scheduledPolicy?.policyId !== detail.scheduledPolicy?.policyId
          )
            throw new Error('정산 조건이 바뀌었어요. 학생 상세를 다시 불러와 주세요.');
          setUncertain(true);
          return changeTuition(String(detail.tutoringId), value, signal);
        },
        (result) => sheet.close(() => onSaved(result)),
      )
      .catch(() => {});
  }
  return (
    <BottomSheet
      sheet={sheet}
      accessibilityLabel="수업료 변경"
      dismissLabel="수업료 변경 닫기"
      dismissDisabled={submission.pending}
      onDismiss={() => {
        if (!submission.pending) sheet.close(uncertain ? onReload : onClose);
      }}
      style={s.sheet}
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={s.handle} />
        <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
          <Text role="heading" style={s.title}>
            수업료를 바꿀까요?
          </Text>
          <Text style={s.description}>
            지금 사이클의 정산은 그대로 두고, 다음 사이클
            {date ? `(${Number(date.slice(5, 7))}월 ${Number(date.slice(8, 10))}일)` : ''}부터 새
            금액이 적용돼요. 바꾼 내용은 이력으로 남아요.
          </Text>
          {detail.scheduledPolicy && (
            <Text style={s.description}>이미 예정된 수업료는 새 금액으로 바뀌어요.</Text>
          )}
          <Text style={s.label}>
            새 수업료 ({detail.currentPolicy.settlementSessionCount}회)
            <Text style={{ color: '#0075FF' }}>*</Text>
          </Text>
          <TextInput
            accessibilityLabel="새 수업료"
            value={value}
            onChangeText={setValue}
            onBlur={() => setTouched(true)}
            editable={!submission.pending && !uncertain}
            keyboardType="number-pad"
            inputMode="numeric"
            maxLength={8}
            aria-invalid={rangeError}
            style={[s.input, rangeError && s.inputError]}
            placeholder="10,000원~10,000,000원"
          />
          {rangeError && (
            <Text role="alert" style={s.rangeError}>
              10,000원 ~ 10,000,000원 사이로 입력해 주세요
            </Text>
          )}
          {(error || submission.error) && (
            <Text role="alert" style={s.error}>
              {error ||
                (uncertain
                  ? '변경 결과를 확인하지 못했어요. 다시 저장하지 말고 학생 상세에서 적용 예정 금액을 확인해 주세요.'
                  : '정산 조건 또는 연결 상태를 확인해 주세요. 금액은 그대로 유지했어요.')}
            </Text>
          )}
        </ScrollView>
        <View style={[s.actions, { paddingBottom: Math.max(24, insets.bottom) }]}>
          <BottomDim color={semantic.surface.subtle} />
          {uncertain && submission.error ? (
            <ActionButton label="학생 상세 다시 확인" onPress={() => sheet.close(onReload)} />
          ) : (
            <ActionButton
              label="다음 사이클부터 적용"
              disabled={!valid || submission.pending || uncertain}
              loading={submission.pending}
              onPress={save}
            />
          )}
          <ActionButton
            label="취소"
            variant="text"
            disabled={submission.pending}
            onPress={() => sheet.close(uncertain ? onReload : onClose)}
          />
        </View>
      </KeyboardAvoidingView>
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
  content: { paddingHorizontal: 24, gap: 12, paddingBottom: 16 },
  title: { fontSize: 20, lineHeight: 28, fontWeight: '700', color: '#2D303D' },
  description: { fontSize: 14, lineHeight: 18, color: '#8B8F99' },
  label: { fontSize: 14, fontWeight: '600', color: '#2D303D', marginTop: 8, paddingHorizontal: 8 },
  input: {
    height: 52,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderRadius: 4,
    borderColor: '#0075FF',
    backgroundColor: '#fff',
    fontSize: 16,
    color: '#2D303D',
  },
  actions: { paddingHorizontal: 24, gap: 8, paddingTop: 16 },
  inputError: { borderColor: semantic.border.warning, color: semantic.text.feedback.warning },
  rangeError: {
    fontSize: 12,
    lineHeight: 18,
    color: semantic.text.feedback.warning,
    paddingHorizontal: 8,
    marginTop: -8,
  },
  error: { fontSize: 12, lineHeight: 18, color: '#C43434' },
});
