import { useState } from 'react';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { CAN_PREVIEW } from '@/config/review';
import { IntroductionInputScreen } from './IntroductionInputScreen';
import { OTHER, emptyIntroductionInput } from './input';
import type { IntroductionInput } from './input';
import { SubmitNotice } from './SubmitNotice';

/** 시안에 그려진 선택 상태입니다. 모든 묶음에서 '기타'를 골랐지만 직접 입력은 비어 있습니다. */
const filledInput: IntroductionInput = {
  ...emptyIntroductionInput,
  school: '이화여대 영어교육과',
  status: OTHER,
  experiences: [OTHER],
  strengths: [OTHER],
  lessonStyles: [OTHER],
  targets: [OTHER],
  fits: [OTHER],
};

/** 필수 항목을 모두 채운 상태입니다. "무료 진단 받기"가 켜진 모습을 봅니다. */
const completeInput: IntroductionInput = {
  ...emptyIntroductionInput,
  school: '이화여대 영어교육과',
  status: '재학생',
  experiences: ['학원 조교'],
  strengths: ['학교 기출 분석'],
  lessonStyles: ['내신 대비'],
  targets: ['초등'],
  fits: ['상위권 굳히기'],
};

export function InputPreview() {
  const { state } = useLocalSearchParams<{ state?: string }>();
  const router = useRouter();
  const [submitted, setSubmitted] = useState(false);
  if (!CAN_PREVIEW) return <Redirect href="/home" />;
  return (
    <>
      <IntroductionInputScreen
        key={state}
        initialInput={
          state === 'filled' ? filledInput : state === 'complete' ? completeInput : undefined
        }
        referenceCount="N"
        onBack={() => {
          if (router.canGoBack()) router.back();
          else router.replace('/dev/preparation-home');
        }}
        onSubmit={() => setSubmitted(true)}
      />
      <SubmitNotice
        visible={submitted}
        message="미리보기예요. 진단 결과 화면은 아직 연결되지 않았고, 입력한 내용은 저장하지 않아요."
        onClose={() => setSubmitted(false)}
      />
    </>
  );
}
