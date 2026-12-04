# T-18 설정

## 구성

- `src/app/settings.tsx`: 설정 조회, 로그아웃·탈퇴 후 초기화와 이동
- `src/features/settings/SettingsScreen.tsx`: 프로필, 내 과외 소개서, 결제·이용권, 알림, 계정
- `src/features/settings/apiData.ts`: 서버 응답을 화면 문구로 변환
- `src/features/home/InstallSheet.tsx`: 홈 배너와 함께 쓰는 홈 화면 추가·알림 켜기 시트
- `src/features/home/NotificationOffSheet.tsx`: 알림이 켜진 상태의 안내·알림 끄기 시트
- `src/components/Toast.tsx`: 화면 아래쪽 완료 안내. 기본 3초 뒤 사라진다.
- `src/components/BottomSheet.tsx`: `feat/36-report-update`, `feat/43-student-list`와 같은 파일

## 서버 값 표시

백엔드는 현재 프로필·로그인 정보만 실제 값으로 내려주고, 소개서·이용권·구독·알림은 고정 기본값(`NONE`, 0, false)을 내려준다.

- 소개서: `unlockedAt`이 있으면 열림, `NONE`이면 없음, 그 밖의 확정되지 않은 상태는 `-`
- 커리큘럼 이용권: 보유 수량과 만료일이 있으면 `~ M월 D일`, 요청 중이면 승인 대기, 아니면 없음
- 구독: 요청 중이면 승인 대기, `NONE`이면 학생 1명 무료, 다음 결제일이 있으면 이용 중
- 이용권 연장 가능 여부와 입금 내역은 응답에 없어 실제 화면에서는 줄을 표시하지 않는다.

## 연결 전 범위

- 알림 등록 API·웹 푸시가 없어 실제 화면의 "알림 허용하기"와 "알림 끄기"는 준비 중 안내만 표시한다. 켜짐·꺼짐을 바꾸거나 브라우저 권한을 요청하지 않는다. 연결할 때 `onAllowNotification`, `onTurnOffNotification`을 전달한다.
- 내 과외 소개서, 1개월 연장, 발송 기록은 준비 중 안내를 표시한다.
- 회원 탈퇴는 기존 확인 창을 유지한다. 시안의 탈퇴 바텀시트는 아직 적용하지 않았다.

## 미리보기

개발·검토용 빌드에서만 열리며 로그아웃·탈퇴·알림 권한을 실제로 처리하지 않는다.

- `/dev/settings`: 알림 꺼짐. 홈 화면 알림 → 알림 허용하기를 누르면 켜짐으로 바뀌고 배너를 표시
- `state=on`: 알림 켜짐. 홈 화면 알림 → 알림 끄기를 누르면 꺼짐으로 바뀌고 토스트를 표시
- `state=empty`: 현재 서버 기본값과 같은 상태
