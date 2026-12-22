export function isTeacherPushEnabled() {
  return false;
}

export async function enableTeacherPush(): Promise<void> {
  throw new Error('웹 브라우저에서 홈 화면 알림을 설정해 주세요.');
}

export async function disableTeacherPush(): Promise<void> {
  throw new Error('알림을 켠 웹 브라우저에서 설정해 주세요.');
}
