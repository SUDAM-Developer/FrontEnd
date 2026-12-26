import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LessonStepCard } from '@/components/LessonStepCard';
import { IntroductionDiagnosisCard } from '@/components/IntroductionDiagnosisCard';
import { activePreparationStep, preparationCount, preparationSteps } from './preparation';
import type { PreparationState, PreparationStep } from './preparation';
export { preparationSteps } from './preparation';
export type { PreparationStep } from './preparation';
export function FirstTutoring({
  onStep,
  onIntroductionCard,
  onDirectTutoring,
  completed = [],
  preparation,
  showIntro = true,
  onHide,
  hiding = false,
  errorMessage,
}: {
  onStep: (step: PreparationStep) => void;
  /** 진단 결과 카드는 '소개서 만들기' 단계와 달리 저장된 결과 화면으로 갑니다. */
  onIntroductionCard: () => void;
  /** 커리큘럼 없이 바로 과외를 만듭니다. 없으면 과외 만들기 단계와 같게 동작합니다. */
  onDirectTutoring?: () => void;
  completed?: PreparationStep[];
  preparation?: PreparationState;
  showIntro?: boolean;
  onHide?: () => void;
  hiding?: boolean;
  errorMessage?: string;
}) {
  const value = preparation ?? { introduction: 'not-started', completed };
  const active = activePreparationStep(value);
  const approved = value.introduction === 'approved';
  // 승인 카드는 ①만 마친 동안 보여 줍니다. 다음 단계를 마치면 카드 없이 남은 단계를 강조합니다.
  const justApproved = approved && !value.completed.some((id) => id !== 'introduction');
  return (
    <View>
      {showIntro && (
        <>
          <View style={s.intro}>
            <Text role="heading" style={s.title}>
              첫 과외 준비를 함께 시작해요
            </Text>
            <Text style={s.description}>
              네 단계를 마치고 과외를 만들면 기록 · 일정 · 정산이 열려요.
            </Text>
            {value.introduction !== 'not-started' && (!approved || justApproved) && (
              <View style={s.diagnosis}>
                <IntroductionDiagnosisCard
                  status={value.introduction}
                  description={value.diagnosisDescription}
                  onPress={onIntroductionCard}
                />
              </View>
            )}
          </View>
          <View style={s.divider} />
        </>
      )}
      <View style={s.steps}>
        <Text role="heading" style={s.progress}>
          첫 과외 준비{' '}
          <Text style={s.count}>{value.completedCount ?? preparationCount(value.completed)}</Text>/4
        </Text>
        {value.canHide && onHide && (
          <Pressable
            role="button"
            accessibilityLabel="첫 과외 준비 카드 숨기기"
            disabled={hiding}
            onPress={onHide}
          >
            <Text style={s.link}>{hiding ? '숨기는 중' : '카드 닫기 ×'}</Text>
          </Pressable>
        )}
        {errorMessage && <Text role="alert">{errorMessage}</Text>}
        {preparationSteps.map((step, index) => {
          const done = value.completed.includes(step.id) && active !== step.id;
          const description =
            value.subtitles?.[step.id] ??
            (step.id === 'introduction' && value.introduction === 'approved'
              ? '소개서 전문 열림 · 다시 보기, 복사'
              : step.id === 'introduction' && value.introduction !== 'not-started'
                ? '진단 결과 보기 · 전문은 결제 후'
                : step.id === 'student' && value.studentDescription
                  ? value.studentDescription
                  : step.description);
          return (
            <LessonStepCard
              key={step.id}
              number={index + 1}
              title={step.title}
              description={description}
              state={
                active === step.id
                  ? 'active'
                  : done || (step.id === 'introduction' && approved)
                    ? 'completed'
                    : 'default'
              }
              onPress={() => onStep(step.id)}
            />
          );
        })}
        <Pressable
          role="button"
          accessibilityLabel="이미 학생이 있어요 · 바로 과외 만들기"
          onPress={onDirectTutoring ?? (() => onStep('tutoring'))}
          style={s.shortcut}
        >
          <Text style={s.link}>이미 학생이 있어요 · 바로 과외 만들기</Text>
        </Pressable>
      </View>
    </View>
  );
}
const s = StyleSheet.create({
  intro: { paddingHorizontal: 24, paddingTop: 16, paddingBottom: 20 },
  title: { fontSize: 20, lineHeight: 26, fontWeight: '700', color: '#0F1117' },
  description: { fontSize: 13, lineHeight: 18, color: '#848A91', marginTop: 8 },
  diagnosis: { marginTop: 12 },
  divider: { height: 12, backgroundColor: '#F7F8FB' },
  steps: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 24 },
  progress: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
    color: '#383B46',
    paddingHorizontal: 4,
    marginBottom: 12,
  },
  count: { color: '#0070EF' },
  shortcut: { minHeight: 48, alignItems: 'center', justifyContent: 'center', marginTop: 12 },
  link: { fontSize: 12, lineHeight: 18, color: '#848A91', textDecorationLine: 'underline' },
});
