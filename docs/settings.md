# T-18 설정

## 구성

- `src/app/settings.tsx`: 설정 조회, 로그아웃·탈퇴 후 초기화와 이동
- `src/features/settings/SettingsScreen.tsx`: 프로필, 내 과외 소개서, 결제·이용권, 알림, 계정
- `src/features/settings/apiData.ts`: 서버 응답을 화면 문구로 변환
- `src/features/home/InstallSheet.tsx`: 홈 배너와 함께 쓰는 홈 화면 추가·알림 켜기 시트
- `src/features/home/NotificationOffSheet.tsx`: 알림이 켜진 상태의 안내·알림 끄기 시트
- `src/app/settings/profile.tsx`, `src/features/settings/ProfileEditScreen.tsx`: T-38 내 정보 관리
- `src/features/settings/SentRecordsScreen.tsx`, `sentRecords.ts`: T-21 발송 기록 화면과 표시 모델
- `src/features/settings/WithdrawalSheet.tsx`: 탈퇴 확인 시트
- `src/components/Toast.tsx`: 화면 아래쪽 완료 안내. 기본 3초 뒤 사라진다.
- `src/components/BottomSheet.tsx`: `feat/36-report-update`, `feat/43-student-list`와 같은 파일

## 서버 값 표시

설정 API의 프로필·소개서·이용권·구독·알림 값을 표시하며, 확인되지 않은 상태를 임의로 채우지 않는다.

- 소개서: `UNLOCKED`는 열림, `DIAGNOSED`는 진단 완료, `PENDING`은 승인 대기, `NONE`은 없음, 알 수 없는 상태는 `-`
- 커리큘럼 이용권: 보유 수량과 만료일이 있으면 `~ M월 D일`, 요청 중이면 승인 대기, 아니면 없음
- 구독: 요청 중이면 승인 대기, `NONE`이면 학생 1명 무료, 다음 결제일이 있으면 이용 중
- 커리큘럼 이용권·구독·입금 내역은 상태만 표시하며 화면을 이동하지 않는다. 입금 내역은 `GET /api/v1/payment-requests`의 상품별 최근 상태이고, 요청이 없으면 `없음`으로 표시한다. 소개서 전문의 상태는 태그(열림 · 승인 대기 · 진단 결과 · 없음)로 보여 준다.
- 1개월 연장 줄은 항상 표시한다. 누르면 설정 화면에서 바로 연장하고 토스트를 보여 주며, 연장할 이용권이 없으면 안내만 한다.

## 내 정보 관리 (T-38)

- 프로필 카드의 [수정]으로 연다. 설정 조회의 이름·과목을 채우고 `PUT /api/v1/users/me/profile`로 저장한다.
- 이름은 2~10자, 과목은 한 개 이상, 기타 과목은 1~20자. 너무 긴 값은 바로, 모자란 값은 입력을 마친 뒤 오류를 표시한다.
- 기타를 막 골라 입력칸이 비어 있으면 [저장하기]는 켜져 있고, 누르면 저장하지 않고 오류를 표시한다.
- 저장하면 설정으로 돌아가 토스트를 한 번 표시한다. 실패하면 입력을 유지하고 다시 시도할 수 있다. 뒤로 가기는 바꾼 내용을 버린다.
- 토스트는 `src/features/settings/settingsNotice.ts`의 메모리 값으로 전달한다.

## 발송 기록 (T-21)

- `src/app/settings/sent-records.tsx`에서 `GET /api/v1/reports/deliveries`를 조회한다. 공유 기록(`link_shares`) 목록 API가 없어 정산 리포트만 보이며, 화면에도 그렇게 안내한다.
- `SENT`는 보냄(발송 시각), 열람 시각이 있으면 확인함(열람 시각), `GENERATED`·`FAILED`는 발송 전(리포트를 만든 시각), `SCHEDULED`는 예약됨. 예약 발송은 서버에서 아직 쓰지 않고 예약 시각도 응답에 없다.
- 받는 사람 이름이 응답에 없어 `학생 이름 + 학부모님`으로 표시한다.
- 설정의 건수는 보냄과 확인함을 더한 수다. 설정 응답의 `sentCount`가 항상 0이라 쓰지 않는다. 불러오기 전이나 실패하면 `보기`로 표시한다.
- 입금 안내 다시 보내기, 근황, 일정 공유 등은 목록 API가 생기면 `SentRecord`로 변환해 합치고 `reportsOnly`를 뺀다.

## 회원 탈퇴

- 확인 체크를 해야 [탈퇴하기]가 켜진다. [취소]와 시트 바깥은 시트만 닫고, 처리 중에는 닫을 수 없다.
- `GET /api/v1/invoices`에서 `CONFIRM_REQUESTED`인 교육비가 있을 때만 경고를 표시한다. 금액은 남은 금액(`balance`)이며 여러 건이면 `(윤서아 360,000원 외 1건)`으로 줄인다.
- 조회가 끝나기 전에는 체크할 수 없다. 조회에 실패하면 불러오지 못했다고 알리고 탈퇴는 막지 않는다.
- `DELETE /api/v1/users/me`가 성공하면 첫 화면(T-01)으로 이동해 토스트를 한 번 표시한다. 실패하면 시트에 오류를 표시하고 다시 시도할 수 있다.
- 토스트 여부는 `src/features/auth/loginNotice.ts`의 메모리 값으로 전달한다. 로그아웃은 표시하지 않는다.

## 연결 전 범위

- 알림 등록 API·웹 푸시가 없어 실제 화면의 "알림 허용하기"와 "알림 끄기"는 준비 중 안내만 표시한다. 켜짐·꺼짐을 바꾸거나 브라우저 권한을 요청하지 않는다. 연결할 때 `onAllowNotification`, `onTurnOffNotification`을 전달한다.
- 내 과외 소개서는 운영 API 화면으로 연결한다.

## 미리보기

개발·검토용 빌드에서만 열리며 로그아웃·탈퇴·알림 권한을 실제로 처리하지 않는다.

- `/dev/settings`: 알림 꺼짐. 홈 화면 알림 → 알림 허용하기를 누르면 켜짐으로 바뀌고 배너를 표시
- 회원 탈퇴: 입금 확인 대기 1건. `state=on`은 2건, `state=empty`는 없음. `withdraw=error`는 탈퇴 실패
- `state=on`: 알림 켜짐. 홈 화면 알림 → 알림 끄기를 누르면 꺼짐으로 바뀌고 토스트를 표시
- `/dev/sent-records`: 발송 기록. `tab=viewed|scheduled|unsent`로 탭을, `state=empty|loading|error`로 상태를 확인
- `state=edit`: 내 정보 관리. `save=error`를 붙이면 저장 실패
- `state=empty`: 현재 서버 기본값과 같은 상태
