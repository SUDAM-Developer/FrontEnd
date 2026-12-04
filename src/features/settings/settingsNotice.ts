/** 다른 화면에서 설정으로 돌아왔을 때 한 번만 표시할 안내입니다. 새로고침하면 사라집니다. */
export const settingsNotices = {
  // 좁은 화면에서 "이름으로"가 단어 중간에서 끊기지 않도록 붙여 둡니다.
  profileSaved:
    '이름과 과목을 저장했어요 · 다음 카톡 카드부터 바뀐 이\u2060름\u2060으\u2060로 나가요',
};

let pending: keyof typeof settingsNotices | null = null;

export function setSettingsNotice(notice: keyof typeof settingsNotices) {
  pending = notice;
}

/** 대기 중인 안내 문구를 꺼내고 비웁니다. */
export function takeSettingsNotice() {
  const message = pending && settingsNotices[pending];
  pending = null;
  return message;
}
