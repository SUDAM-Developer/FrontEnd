import { useState } from 'react';
import { useRouter } from 'expo-router';
import { IntroductionInputScreen } from './IntroductionInputScreen';
import { SubmitNotice } from './SubmitNotice';

/** 설정의 "내 과외 소개서 만들기"에서 여는 T-24 입니다. 진단 API가 나오기 전까지 입력값을 저장하지 않습니다. */
export function IntroductionInputRoute() {
  const router = useRouter();
  const [submitted, setSubmitted] = useState(false);
  const back = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/settings');
  };
  return (
    <>
      <IntroductionInputScreen
        referenceCount="N"
        onBack={back}
        onSubmit={() => setSubmitted(true)}
      />
      <SubmitNotice
        visible={submitted}
        message="무료 진단은 아직 준비 중이에요. 입력한 내용은 저장되지 않았어요. 이용할 수 있게 되면 안내해 드릴게요."
        onClose={() => {
          setSubmitted(false);
          back();
        }}
      />
    </>
  );
}
