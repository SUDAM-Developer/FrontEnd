import { Redirect, useRouter } from 'expo-router';
import { CAN_PREVIEW } from '@/config/review';
import { LessonStepSelectScreen } from '@/features/onboarding/LessonStepSelectScreen';

export default function LessonStepPreview() {
  const router = useRouter();
  if (!CAN_PREVIEW) return <Redirect href="/lesson-step" />;
  return <LessonStepSelectScreen onBack={() => router.replace('/dev/profile')} />;
}
