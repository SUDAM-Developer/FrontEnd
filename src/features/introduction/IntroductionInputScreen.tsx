import { introInputError } from './apiModel';
import arrowBackImage from '../../../assets/images/arrow_back.svg';
import { useState } from 'react';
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
import type { FieldLabelProps } from '@/components/FormFields';
import { SelectButton } from '@/components/SelectButton';
import { semantic } from '@/styles/colors';
import { gap, padding, radius } from '@/styles/measurement';
import { lineHeight, typography } from '@/styles/typography';
import {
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
} from './input';
import type { IntroductionInput } from './input';

type Props = {
  initialInput?: IntroductionInput;
  /** 안내 상자의 "인기 선생님 소개서 N건"에 들어갈 건수 */
  referenceCount: string | null;
  apiMode?: boolean;
  submitting?: boolean;
  errorMessage?: string;
  savedMessage?: string;
  onBack: () => void;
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
  onBack,
  onSubmit,
}: Props) {
  const [input, setInput] = useState(initialInput);
  const complete = apiMode ? !introInputError(input) : isIntroductionInputComplete(input);
  const update = (change: Partial<IntroductionInput>) =>
    setInput((current) => ({ ...current, ...change }));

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

            <OptionGroup label="현재 상황" role="radiogroup" tight>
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

            <OptionGroup role={apiMode ? 'radiogroup' : 'group'} label="가르쳐 본 경험">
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

            <OptionGroup label="내 강점" hint={`(${MAX_STRENGTHS}개까지)`}>
              {strengthOptions.map((option) => {
                const selected = input.strengths.includes(option);
                return (
                  <Chip
                    key={option}
                    muted
                    label={option}
                    selected={selected}
                    disabled={submitting || (!selected && input.strengths.length >= MAX_STRENGTHS)}
                    onPress={() => update({ strengths: toggle(input.strengths, option) })}
                  />
                );
              })}
            </OptionGroup>

            <OptionGroup role={apiMode ? 'radiogroup' : 'group'} label="수업 스타일">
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

            {apiMode &&
              (
                [
                  ['status', '현재 상황', input.status === '기타'],
                  ['experience', '가르쳐 본 경험', input.experiences.includes('기타')],
                  ['strength', '내 강점', input.strengths.includes('기타')],
                  ['style', '수업 스타일', input.lessonStyles.includes('기타')],
                  ['target', '가르칠 학생', input.targets.includes('기타')],
                  ['fit', '잘 맞는 학생', input.fits.includes('기타')],
                ] as const
              )
                .filter(([, , selected]) => selected)
                .map(([key, label]) => (
                  <TextField
                    key={key}
                    label={`기타 ${label}`}
                    value={input.other?.[key] ?? ''}
                    editable={!submitting}
                    maxLength={20}
                    onChangeText={(value) => update({ other: { ...input.other, [key]: value } })}
                  />
                ))}
            <TextField
              label="성과 · 내 경험 한 줄"
              required={false}
              editable={!submitting}
              maxLength={apiMode ? 80 : undefined}
              value={input.achievement}
              onChangeText={(achievement) => update({ achievement })}
              placeholder="예: 3등급이던 모의고사를 6개월만에 1등급으로 올렸어요"
            />
          </View>
        </ScrollView>

        <View style={s.cta}>
          {complete ? null : (
            <Text style={s.helpText}>필수항목을 모두 채우면 진단받을 수 있어요.</Text>
          )}
          {errorMessage && (
            <Text role="alert" style={s.helpText}>
              {errorMessage}
            </Text>
          )}
          {savedMessage && (
            <Text role="status" style={s.helpText}>
              {savedMessage}
            </Text>
          )}
          <ActionButton
            label={apiMode ? '입력 저장하기' : '무료 진단 받기'}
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
  children: ReactNode;
};

/** 라벨 + 선택지 묶음 */
function OptionGroup({ role = 'group', tight, children, ...label }: OptionGroupProps) {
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
    </View>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, alignItems: 'center', backgroundColor: semantic.surface.input },
  phone: { flex: 1, width: '100%', maxWidth: 390 },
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
