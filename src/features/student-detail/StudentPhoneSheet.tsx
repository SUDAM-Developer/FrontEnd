import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getStudentDetail, saveStudentPhone } from '@/apis/studentDetail';
import { ActionButton } from '@/components/ActionButton';
import { BottomDim } from '@/components/BottomDim';
import { BottomSheet, useBottomSheet } from '@/components/BottomSheet';
import { TextInput } from '@/components/TextInput';
import { useSubmission } from '@/features/session-record/useSubmission';
import { apiMessage } from '@/hooks/useApiResource';
import { semantic } from '@/styles/colors';
import { gap, padding, radius } from '@/styles/measurement';
import { typography } from '@/styles/typography';
import { INVALID_PHONE_MESSAGE, formatPhone, isValidPhone } from '@/utils/phone';
import type { StudentDetail } from './model';

/** T-17 '받는 사람'의 번호 추가·수정 시트 */
export function StudentPhoneSheet({
  tutoringId,
  onClose,
  onSaved,
  onReload,
}: {
  tutoringId: number;
  onClose: () => void;
  onSaved: (receivers: StudentDetail['receivers']) => void;
  onReload: () => void;
}) {
  const sheet = useBottomSheet(),
    insets = useSafeAreaInsets(),
    submission = useSubmission();
  const [phone, setPhone] = useState('');
  const [touched, setTouched] = useState(false);
  const [error, setError] = useState('');
  const valid = isValidPhone(phone);
  // 저장에 실패해도 서버에 반영됐을 수 있어, 닫을 때 상세를 다시 불러옵니다.
  const close = () => {
    if (!submission.pending) sheet.close(error ? onReload : onClose);
  };
  function save() {
    if (!valid || submission.pending) return;
    setError('');
    void submission
      .run(
        async (signal) => {
          try {
            await saveStudentPhone(String(tutoringId), phone, signal);
            return (await getStudentDetail(String(tutoringId), signal)).receivers;
          } catch (e) {
            if (!signal.aborted) setError(apiMessage(e));
            throw e;
          }
        },
        (receivers) => sheet.close(() => onSaved(receivers)),
      )
      .catch(() => {});
  }
  return (
    <BottomSheet
      sheet={sheet}
      accessibilityLabel="학생 번호 입력"
      dismissLabel="학생 번호 입력 닫기"
      dismissDisabled={submission.pending}
      onDismiss={close}
      busy={submission.pending}
      style={s.sheet}
    >
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={s.handle} />
        <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
          <View style={s.texts}>
            <Text role="heading" style={s.title}>
              학생 번호를 입력해 주세요
            </Text>
            <Text style={s.description}>저장하면 학생에게 초대 링크를 보낼 수 있어요.</Text>
          </View>
          <View style={s.field}>
            <Text style={s.label}>
              학생 휴대폰 번호<Text style={s.required}>*</Text>
            </Text>
            {/* 시안: 빈 칸은 여백 12·글자 14, 입력한 뒤에는 여백 16·글자 13입니다. */}
            <TextInput
              inset={Boolean(phone)}
              large={!phone}
              accessibilityLabel="학생 휴대폰 번호"
              value={phone}
              onChangeText={(text) => setPhone(formatPhone(text))}
              onBlur={() => setTouched(true)}
              editable={!submission.pending}
              errorMessage={
                touched && phone.length > 0 && !valid ? INVALID_PHONE_MESSAGE : undefined
              }
              keyboardType="phone-pad"
              placeholder="학생 휴대폰 번호를 입력해주세요"
            />
            {error ? (
              <Text role="alert" style={s.error}>
                {error}
              </Text>
            ) : null}
          </View>
        </ScrollView>
        <View style={[s.actions, { paddingBottom: Math.max(insets.bottom + 24, 52) }]}>
          <BottomDim />
          <ActionButton
            label="저장하기"
            disabled={!valid || submission.pending}
            loading={submission.pending}
            onPress={save}
          />
          <ActionButton
            label="취소"
            variant="secondary"
            short
            disabled={submission.pending}
            onPress={close}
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
    maxHeight: '95%',
    backgroundColor: semantic.surface.subtle,
    borderTopLeftRadius: radius.large,
    borderTopRightRadius: radius.large,
  },
  handle: {
    width: 56,
    height: 4,
    borderRadius: radius.full,
    backgroundColor: semantic.border.default,
    alignSelf: 'center',
    marginTop: padding[12],
    marginBottom: padding[24],
  },
  content: { paddingHorizontal: padding[24], gap: gap[16] },
  texts: { gap: gap[8] },
  title: {
    fontSize: 20,
    lineHeight: 26,
    letterSpacing: -0.2,
    fontWeight: '700',
    color: semantic.text.default.normal,
  },
  description: { ...typography.body[4].medium, color: semantic.text.default.weak },
  field: { gap: gap[8] },
  label: {
    ...typography.body[5].semiBold,
    color: semantic.text.default.neutral,
    paddingHorizontal: padding[8],
  },
  required: { color: semantic.text.brand.assistive },
  error: {
    fontSize: 12,
    lineHeight: 18,
    color: semantic.text.feedback.warning,
    paddingHorizontal: padding[8],
  },
  actions: {
    gap: gap[8],
    paddingHorizontal: padding[24],
    // 시안: 입력칸과 버튼 사이 32. 그라데이션(16)이 입력칸을 덮지 않게 나눠 둡니다.
    marginTop: gap[16],
    paddingTop: padding[16],
    backgroundColor: semantic.surface.input,
  },
});
