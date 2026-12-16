import { saveOnboardingStage } from '@/apis/onboarding';
import { ApiError } from '@/apis/client';
import { AuthGate } from '@/features/auth/AuthGate';
import { LessonStepSelectScreen } from '@/features/onboarding/LessonStepSelectScreen';
import type { LessonStep } from '@/features/onboarding/LessonStepSelectScreen';
import { useRouter } from 'expo-router';

const STAGES = { first: 'PREPARING', existing: 'TEACHING' } as const;

export default function Screen() {
  const router = useRouter();
  const save = async (step: LessonStep, signal: AbortSignal) => {
    try {
      await saveOnboardingStage(STAGES[step], signal);
    } catch (error) {
      // 프로필이 없으면 먼저 등록해야 합니다.
      if (error instanceof ApiError && error.code === 'USER404_2') router.replace('/profile');
      throw error;
    }
  };
  return (
    <AuthGate>
      <LessonStepSelectScreen
        onSave={save}
        onBack={() => router.replace('/profile?from=lesson-step')}
      />
    </AuthGate>
  );
}
