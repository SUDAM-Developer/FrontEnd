/**
 * 로그인 화면에 한 번만 알릴 내용을 담는 메모리 값입니다.
 * 주소(?error=)에 싣지 않으므로 새로고침하면 안내가 다시 뜨지 않습니다.
 */
export type LoginNotice = 'failed' | 'withdrawn';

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
