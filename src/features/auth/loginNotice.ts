/**
 * 로그인 화면에 한 번만 알릴 내용을 담는 메모리 값입니다.
 * 주소(?error=)에 싣지 않으므로 새로고침하면 안내가 다시 뜨지 않습니다.
 */
export type LoginNotice = 'failed' | 'consent-required' | 'withdrawn';

let pendingNotice: LoginNotice | null = null;

export function setLoginNotice(notice: LoginNotice) {
  pendingNotice = notice;
}

export function peekLoginNotice() {
  return pendingNotice;
}

export function clearLoginNotice() {
  pendingNotice = null;
}

export function loginNoticeMessage(notice: LoginNotice | null) {
  if (notice === 'consent-required') return '카카오 로그인에서 필수 동의 항목을 확인해 주세요';
  return notice === 'failed' ? '로그인하지 못했어요' : null;
}
