import arrowBackImage from '../../../assets/images/arrow_back.svg';
import { useEffect, useRef, useState } from 'react';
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

// 첫 과외 준비는 소개서부터, 이미 과외 중이면 기록·일정·정산의 시작인 과외 등록부터 합니다.
const NEXT_ROUTE = { first: '/introduction', existing: '/tutoring/operation' } as const;

type Props = {
  /** 선택한 단계를 저장합니다. 넘기지 않으면 저장 없이 이동합니다(개발 미리보기). */
  onSave?: (step: LessonStep, signal: AbortSignal) => Promise<void>;
  /** 프로필 입력으로 돌아갑니다. */
  onBack: () => void;
};

/** 선생님이 지금 어떤 단계인지 고르는 화면 (T-23) */
export function LessonStepSelectScreen({ onSave, onBack }: Props) {
  const [selected, setSelected] = useState<LessonStep | null>(null);

  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  async function submit() {
    if (!selected || (request.current && !request.current.signal.aborted)) return;
    const controller = new AbortController();
    request.current = controller;
    setSaving(true);
    setFailed(false);
    try {
      await onSave?.(selected, controller.signal);
      if (controller.signal.aborted) return;
      // 다음 화면에서 뒤로 오면 다시 고를 수 있도록, 이 화면을 남기고 저장 상태를 풉니다.
      request.current = null;
      setSaving(false);
      router.push(NEXT_ROUTE[selected]);
    } catch {
      if (controller.signal.aborted) return;
      request.current = null;
      setSaving(false);
      setFailed(true);
    }
  }

  return (
    <SafeAreaView edges={['top', 'bottom']} style={s.safe}>
      <View style={s.phone}>
        <View style={s.navBar}>
          <Pressable
            role="button"
            accessibilityLabel="뒤로 가기"
            disabled={saving}
            onPress={onBack}
            hitSlop={8}
          >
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
                onPress={() => {
                  if (!saving) setSelected(step.id);
                }}
              />
            ))}
          </View>
          {failed && (
            <Text role="alert" style={s.error}>
              선택한 단계를 저장하지 못했어요. 다시 시도해 주세요.
            </Text>
          )}
        </View>

        <View style={s.cta}>
          <ActionButton
            label={failed ? '다시 시도' : '시작하기'}
            disabled={!selected}
            loading={saving}
            onPress={() => void submit()}
          />
        </View>
      </View>
    </SafeAreaView>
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
  error: { ...typography.body[5].medium, color: semantic.text.default.weak },
  cta: { paddingHorizontal: padding[24], paddingVertical: padding[20] },
});
