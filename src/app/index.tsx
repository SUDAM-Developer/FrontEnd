import { useEffect, useState } from 'react';
import { Redirect } from 'expo-router';
import { hasAccessToken, reissueAccessToken, requiresLogin } from '@/apis/client';
import { ApiState } from '@/components/ApiState';

/** 첫 주소(`/`, 홈 화면에 추가한 앱의 시작 주소)는 로그인이 남아 있으면 홈으로 보냅니다. */
export default function Index() {
  const [target, setTarget] = useState<'/home' | '/login' | null>(() =>
    hasAccessToken() ? '/home' : requiresLogin() ? '/login' : null,
  );
  useEffect(() => {
    if (target) return;
    let active = true;
    reissueAccessToken().then(
      () => active && setTarget('/home'),
      // 확인하지 못하면 지금까지처럼 로그인 화면을 보여 줍니다.
      () => active && setTarget('/login'),
    );
    return () => {
      active = false;
    };
  }, [target]);
  return target ? <Redirect href={target} /> : <ApiState />;
}
