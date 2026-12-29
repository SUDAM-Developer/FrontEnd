import { studentGoals } from './input';
import { BottomDim } from '@/components/BottomDim';
import { extractConsultMemo } from '@/apis/consultCurriculum';
import { apiMessage } from '@/hooks/useApiResource';
import { useSubmission } from '@/features/session-record/useSubmission';
import { consultBody } from './apiModel';
import arrowBackImage from '../../../assets/images/arrow_back.svg';
import { useCallback, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActionButton } from '@/components/ActionButton';
import { Chip } from '@/components/Chip';
import { FieldLabel, TextField } from '@/components/FormFields';
import { TextInput } from '@/components/TextInput';
import { Toast } from '@/components/Toast';
import type { TextInputProps } from '@/components/TextInput';
import { semantic } from '@/styles/colors';
import { gap, padding, radius } from '@/styles/measurement';
import { lineHeight, typography } from '@/styles/typography';
import {
  emptyStudentInfo,
  goalOptions,
  gradeOptions,
  isStudentInfoComplete,
  levelOptions,
  periodOptions,
  subjectOptions,
  voucherHelpText,
  weeklyOptions,
} from './input';
import type { StudentInfo, VoucherStatus } from './input';

type OtherKey = 'grade' | 'subject' | 'level' | 'goal' | 'period' | 'weekly';

type Props = {
  apiMode?: boolean;
  submitting?: boolean;
  errorMessage?: string;
  studentNameError?: { value: string; message: string } | null;
  /** 서버가 입금 확인 중이라고 답한 경우처럼, 화면 밖에서 띄우는 토스트 */
  serverToast?: string | null;
  onServerToastHide?: () => void;
  initialInfo?: StudentInfo;
  /** 입력이 바뀔 때마다 불립니다. 뒤로 갔다 와도 남길 때 씁니다. */
  onChange?: (info: StudentInfo) => void;
  voucherStatus: VoucherStatus;
  onBack: () => void;
  /** 필수 항목을 모두 채웠을 때만 불립니다. 입력 글자의 앞뒤 공백은 지워서 넘깁니다. */
  onSubmit: (info: StudentInfo) => void;
};

/** T-26 학생 정보 입력 */
export function StudentInfoScreen({
  apiMode = false,
  submitting = false,
  errorMessage,
  studentNameError,
  serverToast,
  onServerToastHide,
  initialInfo = emptyStudentInfo,
  onChange,
  voucherStatus,
  onBack,
  onSubmit,
}: Props) {
  const [info, setInfo] = useState(initialInfo);
  const [first] = useState(info);
  useEffect(() => {
    if (info !== first) onChange?.(info);
  }, [info, first, onChange]);
  // 이미 이용권을 쓴 학생은 화면에 들어올 때 알립니다.
  const [toast, setToast] = useState<string | null>(() =>
    voucherStatus === 'used' ? voucherHelpText(voucherStatus, initialInfo.studentName) : null,
  );
  const hideToast = useCallback(() => setToast(null), []);
  const capture = useSubmission();
  const [captureError, setCaptureError] = useState('');
  const canImport = apiMode && Platform.OS === 'web';
  let valid = isStudentInfoComplete(info);
  if (apiMode) {
    try {
      consultBody(info);
    } catch {
      valid = false;
    }
  }
  const nameError =
    studentNameError?.value === info.studentName.trim() ? studentNameError.message : undefined;
  const canSubmit = valid && !nameError && !submitting && !capture.pending;
  const update = (change: Partial<StudentInfo>) =>
    setInfo((current) => ({ ...current, ...change }));

  /** '기타'를 골랐을 때 그 항목 바로 아래에 붙는 직접 입력칸 */
  const otherInput = (key: OtherKey) => ({
    visible: key === 'goal' ? studentGoals(info).includes('기타') : info[key] === '기타',
    value: info.other?.[key] ?? '',
    editable: !submitting,
    onChangeText: (text: string) =>
      setInfo((current) => ({ ...current, other: { ...current.other, [key]: text } })),
  });

  function selectCapture() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/png,image/jpeg';
    const previousMemo = info.memo.trim();
    input.onchange = () => {
      const image = input.files?.[0];
      if (!image) return;
      setCaptureError('');
      void capture.run(
        async (signal) => {
          try {
            const extracted = await extractConsultMemo(image, signal);
            const memo = [previousMemo, extracted].filter(Boolean).join('\n\n');
            if (memo.length > 2000)
              throw new Error(
                '기존 메모와 추출한 내용을 합치면 2,000자를 넘어요. 기존 메모를 줄인 뒤 다시 시도해 주세요.',
              );
            return memo;
          } catch (error) {
            if (!signal.aborted) setCaptureError(apiMessage(error));
            throw error;
          }
        },
        (memo) => update({ memo }),
      );
    };
    input.click();
  }

  function submit() {
    if (!canSubmit) return;
    Keyboard.dismiss();
    // 입금 확인 중에는 이동하지 않고 안내만 합니다.
    if (voucherStatus === 'pending') {
      setToast(voucherHelpText(voucherStatus, info.studentName));
      return;
    }
    onSubmit({
      ...info,
      studentName: info.studentName.trim(),
      name: info.name.trim(),
      exam: info.exam.trim(),
      memo: info.memo.trim(),
    });
  }

  return (
    <SafeAreaView edges={['top', 'bottom']} style={s.safe}>
      <KeyboardAvoidingView
        style={s.phone}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={s.navBar}>
          <Pressable
            role="button"
            accessibilityLabel="뒤로 가기"
            onPress={onBack}
            disabled={submitting}
            hitSlop={8}
          >
            <Image source={arrowBackImage} style={s.icon} />
          </Pressable>
          <Text role="heading" style={s.title}>
            학생 정보
          </Text>
          <View style={s.icon} />
        </View>

        <ScrollView
          pointerEvents={submitting ? 'none' : 'auto'}
          style={s.scroll}
          contentContainerStyle={s.content}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          <View style={s.notice}>
            <Text style={s.noticeText}>
              상담에서 들은 내용을 넣으면 비슷한 학생 사례를 바탕으로 커리큘럼 초안을 만들어요.
            </Text>
          </View>

          <View style={s.form}>
            <TextField
              label="학생 이름"
              value={info.studentName}
              errorMessage={nameError}
              onChangeText={(studentName) => update({ studentName })}
              inset
            />
            <OptionGroup label="학년" other={otherInput('grade')}>
              {gradeOptions.map((option) => (
                <Chip
                  key={option}
                  muted
                  role="radio"
                  label={option}
                  selected={info.grade === option}
                  onPress={() => update({ grade: option })}
                />
              ))}
            </OptionGroup>
            <OptionGroup label="과목" other={otherInput('subject')}>
              {subjectOptions.map((option) => (
                <Chip
                  key={option}
                  muted
                  role="radio"
                  label={option}
                  selected={info.subject === option}
                  onPress={() => update({ subject: option })}
                />
              ))}
            </OptionGroup>
            <OptionGroup label="현재 성적" other={otherInput('level')}>
              {levelOptions.map((option) => (
                <Chip
                  key={option}
                  muted
                  role="radio"
                  label={option}
                  selected={info.level === option}
                  onPress={() => update({ level: option })}
                />
              ))}
            </OptionGroup>
            <OptionGroup multiple label="목표 (복수 선택 가능)" other={otherInput('goal')}>
              {goalOptions.map((option) => (
                <Chip
                  key={option}
                  muted
                  role="checkbox"
                  label={option}
                  selected={studentGoals(info).includes(option)}
                  onPress={() =>
                    update({
                      goals: studentGoals(info).includes(option)
                        ? studentGoals(info).filter((g) => g !== option)
                        : [...studentGoals(info), option],
                    })
                  }
                />
              ))}
            </OptionGroup>
            {apiMode ? null : (
              <TextField
                label="이름"
                required={false}
                value={info.name}
                onChangeText={(name) => update({ name })}
                inset
              />
            )}
            <TextField
              label="다가오는 시험"
              required={false}
              value={info.exam}
              onChangeText={(exam) => update({ exam })}
              placeholder="다가오는 시험을 입력해주세요"
            />
            <OptionGroup label="기간" other={otherInput('period')}>
              {periodOptions.map((option) => (
                <Chip
                  key={option}
                  muted
                  role="radio"
                  label={option}
                  selected={info.period === option}
                  onPress={() => update({ period: option })}
                />
              ))}
            </OptionGroup>
            <OptionGroup label="수업 횟수" other={otherInput('weekly')}>
              {weeklyOptions.map((option) => (
                <Chip
                  key={option}
                  muted
                  role="radio"
                  label={option}
                  selected={info.weekly === option}
                  onPress={() => update({ weekly: option })}
                />
              ))}
            </OptionGroup>

            <View style={s.memo}>
              <View style={s.memoHeader}>
                <Text style={s.memoTitle}>상담 메모</Text>
                {canImport && (
                  <Pressable
                    role="button"
                    accessibilityLabel="상담 카톡 캡처로 채우기"
                    disabled={capture.pending || submitting}
                    onPress={selectCapture}
                    style={s.memoLink}
                  >
                    <Text style={s.memoLinkText}>
                      {capture.pending ? '상담 메모 추출 중…' : '상담 카톡 캡처로 채우기'}
                    </Text>
                  </Pressable>
                )}
              </View>
              <TextInput
                accessibilityLabel="상담 메모"
                multiline
                inset
                editable={!capture.pending && !submitting}
                value={info.memo}
                onChangeText={(memo) => update({ memo })}
                placeholder="학부모님이 말씀하신 고민, 목표, 학원 경험 등"
                helperText="커리큘럼에 반영돼요"
              />
              {!!captureError && <Text role="alert">{captureError}</Text>}
            </View>
          </View>
        </ScrollView>

        <View style={s.cta}>
          <BottomDim />
          {toast ? <Toast message={toast} onHide={hideToast} style={s.toast} /> : null}
          {serverToast && onServerToastHide ? (
            <Toast message={serverToast} onHide={onServerToastHide} style={s.toast} />
          ) : null}
          {errorMessage ? <Text role="alert">{errorMessage}</Text> : null}
          <ActionButton
            label="커리큘럼 초안 받기"
            disabled={!canSubmit}
            loading={submitting}
            onPress={submit}
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

type OptionGroupProps = {
  label: string;
  multiple?: boolean;
  other: Pick<TextInputProps, 'value' | 'editable' | 'onChangeText'> & { visible: boolean };
  children: ReactNode;
};

/** 라벨 + 칩 묶음 (필수 항목) */
function OptionGroup({
  label,
  multiple = false,
  other: { visible, ...inputProps },
  children,
}: OptionGroupProps) {
  return (
    <View style={s.group}>
      <View style={s.groupLabel}>
        <FieldLabel label={label} />
      </View>
      <View role={multiple ? 'group' : 'radiogroup'} accessibilityLabel={label} style={s.options}>
        {children}
      </View>
      {visible ? (
        <TextInput
          {...inputProps}
          accessibilityLabel={`기타 ${label}`}
          placeholder="직접 입력해주세요"
          maxLength={20}
          returnKeyType="done"
        />
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, alignItems: 'center', backgroundColor: semantic.surface.input },
  phone: { flex: 1, width: '100%', maxWidth: 440 },
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: padding[24],
    paddingVertical: padding[12],
  },
  icon: { width: 24, height: 24 },
  title: { ...typography.body[1].bold, textAlign: 'center', color: semantic.text.default.strong },
  scroll: { flex: 1 },
  content: { paddingHorizontal: padding[24], gap: gap[8] },
  notice: {
    paddingHorizontal: padding[12],
    paddingVertical: padding[8],
    borderRadius: radius.small,
    backgroundColor: semantic.surface.focused,
  },
  noticeText: {
    ...typography.caption[1].medium,
    lineHeight: lineHeight[12],
    color: semantic.text.brand.assistive,
  },
  form: { paddingVertical: padding[12], gap: gap[20] },
  group: { gap: gap[8] },
  groupLabel: { paddingHorizontal: padding[4] },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: gap[8] },
  memo: { gap: gap[4] },
  memoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: padding[8],
  },
  memoTitle: {
    ...typography.body[4].semiBold,
    lineHeight: lineHeight[13],
    paddingHorizontal: padding[8],
    color: semantic.text.default.neutral,
  },
  memoLink: { height: 24, justifyContent: 'center', paddingHorizontal: padding[12] },
  memoLinkText: {
    ...typography.body[4].semiBold,
    lineHeight: lineHeight[13],
    color: semantic.action.default,
  },
  cta: {
    gap: gap[12],
    paddingHorizontal: padding[24],
    paddingVertical: padding[20],
    backgroundColor: semantic.surface.input,
  },
  toast: { bottom: '100%' },
});
