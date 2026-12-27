/** 알림 권한을 요청하기 전에 현재 실행 환경에서 가능한 다음 행동을 알려 줍니다. */
export function teacherPushEnvironmentMessage(environment: {
  secure: boolean;
  userAgent: string;
  platform: string;
  maxTouchPoints: number;
  standalone: boolean;
  notification: boolean;
  serviceWorker: boolean;
  pushManager: boolean;
}): string | null {
  const ios =
    /iPhone|iPad|iPod/i.test(environment.userAgent) ||
    (environment.platform === 'MacIntel' && environment.maxTouchPoints > 1);
  if (ios && !environment.standalone)
    return '아이폰·아이패드는 Safari에서 홈 화면에 수담을 추가한 뒤, 홈 화면의 수담에서 알림을 켜 주세요. (iOS 16.4 이상)';
  if (!environment.secure)
    return '보안 연결에서 알림을 설정할 수 있어요. https://sudam.app에서 다시 시도해 주세요.';
  if (!environment.notification || !environment.serviceWorker || !environment.pushManager)
    return '알림을 지원하는 브라우저나 홈 화면에 추가한 수담에서 다시 시도해 주세요.';
  return null;
}
