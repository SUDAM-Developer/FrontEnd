import { Redirect } from 'expo-router';
import { CAN_PREVIEW } from '@/config/review';
import { LessonStepSelectScreen } from '@/features/onboarding/LessonStepSelectScreen';

export default function LessonStepPreview() {
  if (!CAN_PREVIEW) return <Redirect href="/lesson-step" />;
  return <LessonStepSelectScreen />;
}
