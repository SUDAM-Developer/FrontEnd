import { introInputError } from './apiModel';
import arrowBackImage from '../../../assets/images/arrow_back.svg';
import { useEffect, useState } from 'react';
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
import { BottomDim } from '@/components/BottomDim';
import { ActionButton } from '@/components/ActionButton';
import { Chip } from '@/components/Chip';
import { FieldLabel, TextField } from '@/components/FormFields';
import type { FieldLabelProps } from '@/components/FormFields';
import { SelectButton } from '@/components/SelectButton';
import { TextInput } from '@/components/TextInput';
import type { TextInputProps } from '@/components/TextInput';
import { semantic } from '@/styles/colors';
import { gap, padding, radius } from '@/styles/measurement';
import { lineHeight, typography } from '@/styles/typography';
import {
  MAX_OTHER_LENGTH,
  MAX_ACHIEVEMENT_LENGTH,
  MAX_STRENGTHS,
  emptyIntroductionInput,
  experienceOptions,
  fitOptions,
  isIntroductionInputComplete,
  lessonStyleOptions,
  statusOptions,
  strengthOptions,
  targetOptions,
  toggle,
  toggleExperience,
  toggleStrength,
} from './input';
import type { IntroductionInput, OtherKey } from './input';

type Props = {
  initialInput?: IntroductionInput;
  /** 안내 상자의 "인기 선생님 소개서 N건"에 들어갈 건수 */
  referenceCount: string | null;
  apiMode?: boolean;
  submitting?: boolean;
  errorMessage?: string;
  savedMessage?: string;
  onRetryDraft?: () => void;
  onBack: () => void;
  /** 사용자가 값을 바꿀 때마다 불립니다. */
  onChange?: (input: IntroductionInput) => void;
  /** 필수 항목을 모두 채웠을 때만 불립니다. 입력 글자의 앞뒤 공백은 지워서 넘깁니다. */
  onSubmit: (input: IntroductionInput) => void;
};

/** T-24 첫 과외 소개서 정보 입력 */
export function IntroductionInputScreen({
  initialInput = emptyIntroductionInput,
  referenceCount,
  apiMode = false,
  submitting = false,
  errorMessage,
  savedMessage,
  onRetryDraft,
  onBack,
  onChange,
  onSubmit,
}: Props) {
  const [input, setInput] = useState(initialInput);
  const [firstInput] = useState(input);
  // 한도를 채운 채 다른 강점을 눌렀을 때만 안내합니다.
  const [strengthLimitHit, setStrengthLimitHit] = useState(false);
  // 처음 값 그대로면 알리지 않아, 손대지 않은 값이 서버 값을 가리지 않습니다.
  useEffect(() => {
    if (input !== firstInput) onChange?.(input);
  }, [input, firstInput, onChange]);
  const complete = apiMode ? !introInputError(input) : isIntroductionInputComplete(input);
  const update = (change: Partial<IntroductionInput>) =>
    setInput((current) => ({ ...current, ...change }));

  /** '기타'를 골랐을 때 그 항목 바로 아래에 붙는 직접 입력칸 */
  const otherInput = (key: OtherKey, selected: readonly (string | null)[]) => ({
    visible: selected.includes('기타'),
    value: input.other?.[key] ?? '',
    editable: !submitting,
    onChangeText: (value: string) =>
      setInput((current) => ({ ...current, other: { ...current.other, [key]: value } })),
  });

  function submit() {
    if (!complete || submitting) return;
    Keyboard.dismiss();
    onSubmit({ ...input, school: input.school.trim(), achievement: input.achievement.trim() });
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
            disabled={submitting}
            onPress={onBack}
            hitSlop={8}
          >
            <Image source={arrowBackImage} style={s.icon} />
          </Pressable>
          <Text role="heading" style={s.title}>
            첫 과외 소개서
          </Text>
          <View style={s.icon} />
        </View>

        <ScrollView
          style={s.scroll}
          contentContainerStyle={s.content}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          <View style={s.notice}>
            <Text style={s.noticeText}>
              {referenceCount === null
                ? '소개서 정보를 입력해 주세요. 진단과 미리보기는 무료예요.'
                : `인기 선생님 소개서 ${referenceCount}건을 바탕으로 만들어요.\n진단과 미리보기는 무료예요.`}
            </Text>
          </View>

          <View style={s.form}>
            <TextField
              label="학교 · 전공"
              editable={!submitting}
              maxLength={apiMode ? 24 : undefined}
              value={input.school}
              onChangeText={(school) => update({ school })}
              placeholder="예: 이화여대 영어교육과"
            />

            <OptionGroup
              label="학적 상태"
              role="radiogroup"
              tight
              other={otherInput('status', [input.status])}
            >
              {statusOptions.map((option) => (
                <SelectButton
                  disabled={submitting}
                  key={option}
                  compact
                  role="radio"
                  label={option}
                  selected={input.status === option}
                  onPress={() => update({ status: option })}
                />
              ))}
            </OptionGroup>

            <OptionGroup
              role={apiMode ? 'radiogroup' : 'group'}
              label="가르쳐 본 경험"
              other={otherInput('experience', input.experiences)}
            >
              {experienceOptions.map((option) => (
                <Chip
                  disabled={submitting}
                  key={option}
                  muted
                  label={option}
                  role={apiMode ? 'radio' : 'checkbox'}
                  selected={input.experiences.includes(option)}
                  onPress={() =>
                    update({
                      experiences: apiMode ? [option] : toggleExperience(input.experiences, option),
                    })
                  }
                />
              ))}
            </OptionGroup>

            <OptionGroup
              label="내 강점"
              hint={`(${MAX_STRENGTHS}개까지)`}
              other={otherInput('strength', input.strengths)}
              notice={strengthLimitHit ? `최대 ${MAX_STRENGTHS}개까지 고를 수 있어요` : undefined}
            >
              {strengthOptions.map((option) => {
                const selected = input.strengths.includes(option);
                return (
                  <Chip
                    key={option}
                    muted
                    label={option}
                    selected={selected}
                    disabled={submitting}
                    onPress={() => {
                      const strengths = toggleStrength(input.strengths, option);
                      setStrengthLimitHit(strengths === input.strengths);
                      update({ strengths });
                    }}
                  />
                );
              })}
            </OptionGroup>

            <OptionGroup
              role={apiMode ? 'radiogroup' : 'group'}
              label="수업 스타일"
              other={otherInput('style', input.lessonStyles)}
            >
              {lessonStyleOptions.map((option) => (
                <Chip
                  disabled={submitting}
                  key={option}
                  muted
                  label={option}
                  role={apiMode ? 'radio' : 'checkbox'}
                  selected={input.lessonStyles.includes(option)}
                  onPress={() =>
                    update({
                      lessonStyles: apiMode ? [option] : toggle(input.lessonStyles, option),
                    })
                  }
                />
              ))}
            </OptionGroup>

            <OptionGroup
              role={apiMode ? 'radiogroup' : 'group'}
              label="가르칠 학생"
              required={apiMode}
              other={otherInput('target', input.targets)}
              tight
            >
              {targetOptions.map((option) => (
                <SelectButton
                  disabled={submitting}
                  key={option}
                  compact
                  label={option}
                  role={apiMode ? 'radio' : 'checkbox'}
                  selected={input.targets.includes(option)}
                  onPress={() =>
                    update({ targets: apiMode ? [option] : toggle(input.targets, option) })
                  }
                />
              ))}
            </OptionGroup>

            <OptionGroup
              role={apiMode ? 'radiogroup' : 'group'}
              label="잘 맞는 학생"
              required={apiMode}
              other={otherInput('fit', input.fits)}
            >
              {fitOptions.map((option) => (
                <Chip
                  disabled={submitting}
                  key={option}
                  muted
                  label={option}
                  role={apiMode ? 'radio' : 'checkbox'}
                  selected={input.fits.includes(option)}
                  onPress={() => update({ fits: apiMode ? [option] : toggle(input.fits, option) })}
                />
              ))}
            </OptionGroup>

            <View style={s.group}>
              <TextField
                label="성과 · 내 경험 한 줄"
                required={false}
                editable={!submitting}
                maxLength={MAX_ACHIEVEMENT_LENGTH}
                value={input.achievement}
                onChangeText={(achievement) => update({ achievement })}
                placeholder="예: 3등급이던 모의고사를 6개월만에 1등급으로 올렸어요"
              />
              {input.achievement.length >= MAX_ACHIEVEMENT_LENGTH ? (
                <Text role="alert" style={s.groupNotice}>
                  {`최대 ${MAX_ACHIEVEMENT_LENGTH}자까지 입력할 수 있어요`}
                </Text>
              ) : null}
            </View>
          </View>
        </ScrollView>

        <View style={s.cta}>
          <BottomDim />
          {complete ? null : (
            <Text style={s.helpText}>필수항목을 모두 채우면 진단받을 수 있어요.</Text>
          )}
          {errorMessage ? (
            <Text role="alert" style={s.helpText}>
              {errorMessage}
            </Text>
          ) : null}
          {savedMessage ? (
            <Text role="status" style={s.helpText}>
              {savedMessage}
            </Text>
          ) : null}
          {onRetryDraft && (
            <ActionButton label="임시 저장 다시 시도" variant="text" onPress={onRetryDraft} />
          )}
          <ActionButton
            label="무료 진단 받기"
            loading={submitting}
            disabled={!complete}
            onPress={submit}
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

type OptionGroupProps = FieldLabelProps & {
  role?: 'group' | 'radiogroup';
  /** true면 선택지 사이를 8px 대신 4px로 좁힙니다. */
  tight?: boolean;
  other: Pick<TextInputProps, 'value' | 'editable' | 'onChangeText'> & { visible: boolean };
  /** 선택지 아래에 보여 줄 안내 */
  notice?: string;
  children: ReactNode;
};

/** 라벨 + 선택지 묶음 */
function OptionGroup({
  role = 'group',
  tight,
  other: { visible, ...inputProps },
  notice,
  children,
  ...label
}: OptionGroupProps) {
  return (
    <View style={s.group}>
      <View style={s.groupLabel}>
        <FieldLabel {...label} />
      </View>
      <View
        role={role}
        accessibilityLabel={label.label}
        style={[s.options, tight && s.optionsTight]}
      >
        {children}
      </View>
      {notice ? (
        <Text role="alert" style={s.groupNotice}>
          {notice}
        </Text>
      ) : null}
      {visible ? (
        <TextInput
          {...inputProps}
          accessibilityLabel={`기타 ${label.label}`}
          placeholder="직접 입력해주세요"
          maxLength={MAX_OTHER_LENGTH}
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
  groupNotice: {
    ...typography.caption[1].medium,
    paddingHorizontal: padding[4],
    color: semantic.text.brand.assistive,
  },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: gap[8] },
  optionsTight: { gap: gap[4] },
  cta: {
    gap: gap[12],
    paddingHorizontal: padding[24],
    paddingVertical: padding[20],
    backgroundColor: semantic.surface.input,
  },
  helpText: {
    ...typography.caption[1].semiBold,
    lineHeight: lineHeight[12],
    textAlign: 'center',
    color: semantic.text.default.weak,
  },
});
