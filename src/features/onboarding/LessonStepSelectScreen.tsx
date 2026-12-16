import { chooseOnboardingStage } from '@/apis/onboarding';
import { useSubmission } from '@/features/session-record/useSubmission';
import arrowBackImage from '../../../assets/images/arrow_back.svg';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActionButton } from '@/components/ActionButton';
import { StepOptionCard } from '@/components/StepOptionCard';
import { semantic } from '@/styles/colors';
import { gap, padding } from '@/styles/measurement';
import { typography } from '@/styles/typography';

export type LessonStep = 'first' | 'existing';

const STEPS: { id: LessonStep; title: string; description: string }[] = [
  {
    id: 'first',
    title: '첫 과외를 준비하고 있어요',
    description: '소개서부터 시작해서 학생에 맞춘 커리큘럼까지 함께해요',
  },
  {
    id: 'existing',
    title: '이미 과외를 하고 있어요',
    description: '지금 하는 과외를 등록하고 기록, 일정, 정산을 바로 시작해요',
  },
];

// TODO: 단계별 이동 경로는 기획 확정 후 바꿉니다. 지금은 첫 과외 준비 홈, 과외 만들기로 보냅니다.
const NEXT_ROUTE = { first: '/home', existing: '/tutoring/operation' } as const;

/** 선생님이 지금 어떤 단계인지 고르는 화면 (T-23) */
export function LessonStepSelectScreen() {
  const submission = useSubmission();
  const [selected, setSelected] = useState<LessonStep | null>(null);

  const back = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/profile');
  };

  return (
    <SafeAreaView edges={['top', 'bottom']} style={s.safe}>
      <View style={s.phone}>
        <View style={s.navBar}>
          <Pressable role="button" accessibilityLabel="뒤로 가기" onPress={back} hitSlop={8}>
            <Image source={arrowBackImage} style={s.icon} />
          </Pressable>
          <Text role="heading" style={s.navTitle}>
            선생님
          </Text>
          <View style={s.icon} />
        </View>

        <View style={s.content}>
          <View style={s.header}>
            <Text role="heading" style={s.title}>
              지금 어떤 단계인가요?
            </Text>
            <Text style={s.helper}>
              {
                '고른 단계에 맞는 화면부터 시작해요.\n소개서와 커리큘럼은 나중에도 언제든 쓸 수 있어요.'
              }
            </Text>
          </View>
          <View role="radiogroup" accessibilityLabel="과외 단계" style={s.cards}>
            {STEPS.map((step) => (
              <StepOptionCard
                key={step.id}
                title={step.title}
                description={step.description}
                selected={selected === step.id}
                onPress={() => setSelected(step.id)}
              />
            ))}
          </View>
        </View>

        <View style={s.cta}>
          {submission.error && (
            <Text role="alert">과외 단계를 저장하지 못했어요. 다시 시도해 주세요.</Text>
          )}
          <ActionButton
            label="시작하기"
            disabled={!selected || submission.pending}
            loading={submission.pending}
            onPress={() => {
              if (selected)
                void submission.run(
                  (signal) =>
                    chooseOnboardingStage(selected === 'first' ? 'PREPARING' : 'TEACHING', signal),
                  () => router.replace(NEXT_ROUTE[selected]),
                );
            }}
          />
        </View>
      </View>
    </SafeAreaView>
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
  navTitle: {
    ...typography.body[1].bold,
    textAlign: 'center',
    color: semantic.text.default.strong,
  },
  content: { flex: 1, paddingHorizontal: padding[24], gap: gap[8] },
  header: { paddingVertical: padding[12] + padding[12], gap: gap[4] },
  title: { ...typography.heading[1].bold, color: semantic.text.default.neutral },
  helper: { ...typography.body[5].medium, color: semantic.text.default.weak },
  cards: { gap: gap[8] },
  cta: { paddingHorizontal: padding[24], paddingVertical: padding[20] },
});
