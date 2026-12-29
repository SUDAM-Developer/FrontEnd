/** 확인된 가입 상태만 화면으로 연결합니다. 알 수 없는 응답을 가입 완료로 보지 않습니다. */
export function loginDestination(value: unknown): '/terms' | '/profile' | '/home' {
  const me = value as { status?: string } | null;
  if (me?.status === 'TERMS_REQUIRED') return '/terms';
  if (me?.status === 'PROFILE_REQUIRED') return '/profile';
  if (me?.status === 'ACTIVE') return '/home';
  throw new Error('로그인 상태를 확인할 수 없어요. 다시 로그인해 주세요.');
}
