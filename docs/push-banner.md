# 공통 PushBanner

`pushBanner.svg`, `pushBanner 표시 방식.svg`를 기준으로 앱 내부 상단 배너를 구현했습니다. OS 상태바는 그리지 않고 Safe Area 아래에 배너를 표시합니다. 기본 좌우 여백 10, 너비 최대 370, 최소 높이 82, 원본 아이콘·그림자를 적용했습니다.

## 구성

- `src/components/PushBanner.tsx`: 브랜드·시각·제목·본문과 탭/접근성 닫기 동작
- `src/features/notifications/PushBannerProvider.tsx`: 전역 표시, 자동 닫기, 순차 큐
- 루트 레이아웃에서 Provider 적용. 기존 화면 UI와 무관하게 `usePushBanner()` 호출 가능

```tsx
const { show, dismiss } = usePushBanner();
const id = show({
  id: 'lesson-ended-123',
  title: '윤서아 학생 수업이 끝났어요',
  message: '잊기 전에 8회차를 기록해 주세요',
  timeLabel: '지금',
  durationMs: 5000,
  onPress: () => {
    /* 확정된 화면 경로로 이동 */
  },
});
dismiss(id);
```

- 기본 표시 5초, `durationMs: 0`이면 유지. 시안에는 시간이 정해져 있지 않아 변경 가능하도록 구성
- 배너 탭 시 닫은 후 콜백 실행. 콜백이 없는 알림은 탭 시 닫기만 수행
- 여러 알림은 동시에 겹치지 않고 순서대로 표시. 동일 ID는 기존 항목 갱신. 최대 5개까지 보관하며 초과 신규 항목은 추가하지 않음
- 앱이 백그라운드이면 배너를 숨기고 타이머 정지, 복귀 시 현재 배너의 표시 시간을 다시 시작
- 자동 닫기와 AppState 구독은 Provider 종료 시 정리
- 원본처럼 닫기 X 버튼은 표시하지 않으며 접근성 닫기 동작을 제공

## 미리보기

`/dev/push-banner`에서 최초 시안 배너를 유지한 상태로 확인합니다. 배너 탭, 5초 자동 닫기, 순차 알림, 긴 문구 및 닫기를 확인할 수 있습니다. 개발 전용이며 production에서는 홈으로 이동합니다.

## 웹 푸시 수신 연결

`public/teacher-push/sw.js`가 알림 제목·본문을 읽고, 열린 창에는 확인 응답을 받는 메시지로 전달합니다. `TeacherPushReceiver`는 등록된 기기와 서비스 워커 출처를 확인한 뒤 배너를 표시합니다. 수신 확인이 없으면 OS 알림을 표시합니다. 루트에서 수신 코드를 연결하며 계정 변경 시 배너 큐를 비웁니다.

알림 이동 주소는 `public/teacher-push/message.js`에서 같은 사이트의 허용된 화면인지 확인합니다. 서버가 주소를 제공하지 않으면 홈으로 이동합니다. 본문의 학생 이름·문구로 회차나 청구서를 추정하지 않습니다. 알림 클릭은 기존 창을 우선 재사용합니다.

권한·토큰 등록은 사용자의 버튼 클릭에서 진행합니다. 수신 창 연결만으로 권한을 요청하거나 토큰 등록 API를 호출하지 않습니다. 실제 휴대폰과 FCM 전송 검증 범위는 `docs/qa/10-mobile-kakao.md`에 정리했습니다.

참고: [Firebase 웹 수신 안내](https://firebase.google.com/docs/cloud-messaging/web/receive-messages)

이 배너는 일반 앱 화면 위의 인앱 오버레이입니다. 네이티브 Modal 위 노출을 보장하는 구현은 아닙니다.
