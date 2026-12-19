import { useEffect, useSyncExternalStore } from 'react';
import { useRootNavigationState, useRouter, useSegments } from 'expo-router';
import { getMe } from '@/apis/auth';
import { hasAccessToken, requiresLogin, subscribeAuthentication } from '@/apis/client';
import { useOnboarding } from '@/features/onboarding/OnboardingProvider';
/** 학부모·학생 공개 링크·로그인·개발 미리보기에는 로그인 이동을 강제하지 않습니다. */
export const isPublicAuthRoute = (segment: string | undefined) =>
  !segment || ['login', 'l', 's', 'dev'].includes(segment);
export function AuthenticationRedirector() {
  const required = useSyncExternalStore(subscribeAuthentication, requiresLogin, () => false);
  const segments = useSegments(),
    router = useRouter(),
    navigation = useRootNavigationState();
  const publicRoute = isPublicAuthRoute(segments[0]);
  const { setProfile, setName, setSelected, setAgreed } = useOnboarding();
  useEffect(() => {
    if (!required) return;
    setProfile({ name: '', subjects: [] });
    setName('');
    setSelected([]);
    setAgreed([false, false, false]);
  }, [required, setProfile, setName, setSelected, setAgreed]);
  useEffect(() => {
    if (!navigation?.key || publicRoute) return;
    if (required) {
      router.replace('/login');
      return;
    }
    if (hasAccessToken()) return;
    const controller = new AbortController();
    // 새로고침으로 메모리 토큰이 없으면 쿠키 재발급을 한 번 허용합니다.
    // 인증 실패는 공통 클라이언트가 required를 알리고, 통신 오류는 페이지 재시도로 처리합니다.
    void getMe(controller.signal).catch(() => {});
    return () => controller.abort();
  }, [navigation?.key, publicRoute, required, router]);
  return null;
}
