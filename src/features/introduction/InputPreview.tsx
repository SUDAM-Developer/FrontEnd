import { useState } from 'react';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { CAN_PREVIEW } from '@/config/review';
import { IntroductionInputScreen } from './IntroductionInputScreen';
import type { IntroductionInput } from './input';
import { SubmitNotice } from './SubmitNotice';

/** 시안에 그려진 선택 상태입니다. 화면 비교에만 사용합니다. */
const filledInput: IntroductionInput = {
  school: '이화여대 영어교육과',
  status: '재학생',
  experiences: ['학원 조교'],
  strengths: ['학교 기출 분석'],
  lessonStyles: ['내신 대비'],
  targets: ['초등'],
  fits: ['상위권 굳히기'],
  achievement: '',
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
        initialInput={state === 'filled' ? filledInput : undefined}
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
