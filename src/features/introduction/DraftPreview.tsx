import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { CAN_PREVIEW } from '@/config/review';
import { DraftScreen } from './DraftScreen';
import { sampleDraft } from './sampleDraftPreview';

const PREVIEW_DELAY_MS = 800;

/** 시안 비교용 미리보기. state: normal(기본) | editing | short | toast */
export function DraftPreview() {
  const { state } = useLocalSearchParams<{ state?: string }>();
  const router = useRouter();
  if (!CAN_PREVIEW) return <Redirect href="/home" />;
  return (
    <DraftScreen
      key={state}
      initialDraft={sampleDraft}
      summary="이화여대 영어교육과 · 영어 · 고등학생"
      initialMode={state === 'short' || state === 'toast' ? 'short' : 'normal'}
      initialEditingKey={state === 'editing' ? 'headline' : undefined}
      initialToast={state === 'toast'}
      onBack={() => {
        if (router.canGoBack()) router.back();
        else router.replace('/dev/preparation-home');
      }}
      // TODO: 초안 생성·복사 API가 정해지면 실제 요청으로 바꿉니다.
      onRegenerate={() =>
        new Promise((resolve) => setTimeout(() => resolve(sampleDraft), PREVIEW_DELAY_MS))
      }
      onCopy={(text) => {
        void globalThis.navigator?.clipboard?.writeText(text);
      }}
    />
  );
}
