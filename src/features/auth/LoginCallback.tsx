import { useEffect, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { getMe } from '@/apis/auth';
import { reissueAccessToken, setAccessToken } from '@/apis/client';
import { Loading } from '@/components/Loading';
import { useOnboarding } from '@/features/onboarding/OnboardingProvider';
import { semantic } from '@/styles/colors';
import { setLoginNotice } from './loginNotice';
import { loginDestination } from './loginDestination';

/** 주소 # 뒤의 값을 읽습니다. 웹에서만 의미가 있습니다. */
function readHashParams() {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return new URLSearchParams();
  return new URLSearchParams(window.location.hash.slice(1));
}

/** 서버가 카카오 로그인을 마치고 돌려보내는 `/login/success` 화면 */
export function LoginSuccess() {
  const router = useRouter();
  const { setProfile } = useOnboarding();
  const [token] = useState(() => readHashParams().get('accessToken'));

  useEffect(() => {
    const controller = new AbortController();
    // 조회 실패·대기 중에도 토큰이 주소에 남지 않도록 즉시 지웁니다.
    if (Platform.OS === 'web')
      window.history.replaceState(
        window.history.state,
        '',
        window.location.pathname + window.location.search,
      );

    (async () => {
      // 서버가 주소에 액세스 토큰을 실어 보내면 쓰고, 아니면 리프레시 토큰 쿠키로 받습니다.
      if (token) setAccessToken(token);
      else await reissueAccessToken();
      const me = await getMe(controller.signal);
      if (controller.signal.aborted) return;
      if (me.status === 'ACTIVE' && me.name) {
        setProfile((current) => ({ ...current, name: me.name ?? current.name }));
      }
      router.replace(loginDestination(me));
    })().catch(() => {
      if (controller.signal.aborted) return;
      setAccessToken(null);
      setLoginNotice('failed');
      router.replace('/login');
    });

    return () => controller.abort();
  }, [router, setProfile, token]);

  return (
    <View style={s.page}>
      <Loading visible />
    </View>
  );
}

/** 서버가 로그인 실패 시 돌려보내는 `/login/failure#code=...` 화면 */
export function LoginFailure() {
  const router = useRouter();

  useEffect(() => {
    const code = readHashParams().get('code');
    setAccessToken(null);
    setLoginNotice(code === 'AUTH401_1' ? 'consent-required' : 'failed');
    router.replace('/login');
  }, [router]);

  return <View style={s.page} />;
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: semantic.surface.input },
});
