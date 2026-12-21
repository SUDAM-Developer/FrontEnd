# 화면 API 연동

기준: 2026-11-18, https://api.sudam.app/v3/api-docs

목록 DTO 확인: https://github.com/SUDAM-Developer/BackEnd/blob/dev/src/main/java/com/sudam/domain/report/dto/response/ReportDeliveryListResponse.java

## 연결한 화면

| 화면                  | API                                               |
| --------------------- | ------------------------------------------------- |
| 정산 리포트 목록      | GET /api/v1/reports/deliveries                    |
| 정산 리포트 상세      | GET /api/v1/reports/{reportId}                    |
| 선생님 이름           | GET /api/v1/users/me                              |
| 코멘트 조회·확인 저장 | GET / PUT /api/v1/reports/{reportId}/comment      |
| 교육비 안내           | GET /api/v1/reports/{reportId}/invoice            |
| 교육비 수정           | POST /api/v1/invoices/{invoiceId}/adjustments     |
| 수입·입금 현황        | GET /api/v1/invoices                              |
| 전액·일부 입금 확인   | POST /api/v1/invoices/{invoiceId}/payments        |
| 약관 동의             | POST /api/v1/users/me/terms-agreements            |
| 프로필 등록·수정      | POST / PUT /api/v1/users/me/profile               |
| 설정 조회             | GET /api/v1/users/me/settings                     |
| 학생 목록             | GET /api/v1/tutorings?status=ACTIVE               |
| 로그아웃·회원 탈퇴    | POST /api/v1/auth/logout, DELETE /api/v1/users/me |

앱의 기본 리포트·수입 경로는 검토 빌드에서도 실제 API만 사용합니다. 조회 실패를 예시 데이터나 빈 목록으로 바꾸지 않습니다. 설정 화면의 이용권·구독·알림 표시 기준은 `docs/settings.md`를 따릅니다.

## 인증

기존 클라이언트의 메모리 Access Token과 HttpOnly Refresh Token 쿠키를 사용합니다. 401이면 토큰 재발급을 한 번 시도하며 동시 요청은 재발급 요청을 공유합니다. 탭 진입·새로고침 시 내 정보로 로그인 상태를 복원합니다. 인증 실패 시 다시 시도·로그인 화면 이동을 제공합니다.

실제 서버의 인증 없는 리포트 조회는 401을 반환합니다. `Origin: https://sudam.app`에 대한 CORS와 credentials 허용을 읽기 전용으로 확인했습니다. 반면 `Origin: https://sudam-team-review.vercel.app`은 서버가 403으로 거절합니다. 검토용 도메인에서도 API를 사용하려면 서버 CORS 허용 목록에 추가해야 합니다. 실제 계정 로그인부터 저장까지의 서버 검증은 수행하지 않았습니다.

## 서버 값 표시

- settlementMonth는 백엔드 YearMonth(예: 2026-09)를 9월 정산으로 표시합니다. 현재 날짜로 재계산하지 않습니다. 목록에는 기간이 없어 각 리포트 상세의 period를 병렬 조회합니다.
- viewedAt이 null이면 열람 시각을 표시하지 않습니다.
- understandingLevel이 null이면 평균 이해도를 `-`로 표시합니다.
- 진도 startLabel/endLabel에 단위 문자열을 덧붙이지 않습니다.
- 인정 회차는 recognizedCount를 사용하고 null일 때만 settlementSessionCnt를 사용합니다.
- 계좌는 bankName + **** + accountLast4 + accountHolder로 표시합니다.
- 월 합계는 서버 summary를 사용하며 입금 확인 성공 후 다시 조회합니다.
- 코멘트 확인 체크는 PUT 저장 성공 뒤 서버 reviewed 값으로 표시합니다. 수정하면 확인을 해제합니다.
- 교육비도 수정 응답의 금액·인정 회차·계좌를 반영합니다.

## 입금 처리

`payments.amount`는 이미 받은 누적 금액이 아닌 **이번에 확인하는 추가 입금액**입니다. 전액 확인은 amount를 생략해 잔액 전부를 확인합니다. 일부 입금은 추가 금액을 입력하고 별도 버튼으로 저장합니다. 금액을 입력하는 동안 전액 확인·재전송 버튼을 비활성화합니다.

입금 안내 재전송과 금융 상태 변경은 별개입니다. 공유만으로 입금을 기록하지 않습니다. 처리 중 버튼과 닫기를 막고 중복 클릭을 차단합니다. 네트워크 단절로 성공 여부를 알 수 없는 상황의 서버 측 멱등성까지 보장하는 것은 아닙니다.

## 카카오톡 공유

공유용 JavaScript 키와 카카오 제품 링크 도메인 설정이 필요합니다. 서버 OAuth 로그인용 키와는 별개입니다. `EXPO_PUBLIC_SHARE_ORIGIN`은 기본 https://sudam.app이며 공유 이미지와 링크의 기준 주소입니다.

정산 리포트·수업 근황·학부모용 다음 숙제·보강 후보에 피드 템플릿을 연결했습니다. 대상을 선택하고 서버에서 공유 내용을 준비한 뒤, 사용자가 다시 버튼을 눌러 SDK 공유 창을 엽니다. 받은 사람이 열어볼 공개 정산 리포트와 보강 링크를 사용합니다. 근황·숙제는 메시지 본문으로 전달하며 링크 루트에는 실제 공개 수업 안내가 표시됩니다.

설정이 없어도 화면을 발송 완료로 바꾸던 LocalSentProvider와 임시 처리를 제거했습니다. 공유 취소·SDK 오류·이미지 조회 실패에는 리포트 발송 확인 API를 호출하지 않습니다. 리포트는 사용자의 ‘보냈어요’ 확인 뒤 /send를 호출하고 서버를 다시 조회합니다. SDK 호출 자체는 실제 메시지 전송 완료를 보증하지 않습니다.

초대·첫 교육비·교육비 재안내 공유와 학부모 공개 수업 안내·교육비 조회를 연결했습니다. 과외 생성 완료 화면에서 초대·첫 교육비를, 학생 목록에서 초대 재발송을, 수입 카드에서 교육비 안내를 보낼 수 있습니다. 수신자 ID는 과외 상세 receivers 또는 리포트·청구 parents만 사용합니다. HOMEWORK는 학부모만 허용합니다.

상세 연결 범위·환경 설정·검증은 `kakao-sharing.md`를 참고합니다.

## 미확정 사항

1. Swagger에서 ReportDeliveryListResponse.items가 약관 Item(code/agreedAt)을 참조하는 문제는 공개 백엔드 dev 브랜치의 실제 DTO로 확인했습니다. 목록은 reportId, tutoringId, studentName, settlementMonth(YearMonth), status, sentAt, viewedAt, createdAt입니다. 기간은 상세 API로 조회합니다. 목록 건수만큼 상세 요청이 추가되므로 목록 API에 기간을 포함하면 요청을 줄일 수 있습니다.
2. 리포트 상세의 발송·열람 시각도 목록 응답을 함께 조회해 표시합니다. 시각이 null이면 미발송·미열람 상태로 표시합니다.
3. 약관 원문 문서·URL은 Swagger에 없습니다. 동의 저장 API는 연결했으나 확정 문서는 별도로 연결해야 합니다.
4. 저장한 과외 조회 API가 추가됐으나 이번 작업에서는 학생 목록의 승인 대기·완료 카드까지 연결하지 않습니다. 실제 학생 목록은 수업 중인 학생을 표시합니다. 자세한 내용은 docs/students.md에 있습니다.
5. 홈·일정 조회·과외 생성·기록·휴강·보강은 연결했습니다. 일정 추가·수정·삭제 및 수업 시간 변경의 요청·공유·반영도 연결했습니다.
6. 기록 조회·저장은 실제 회차 참조와 서버 교재 ID로 연결했습니다. Swagger의 교재 이름 충돌은 백엔드 DTO로 대조했습니다. 임시 교재 ID는 저장하지 않습니다.

## 검증

- 타입 검사, ESLint, Prettier 검사
- 웹 내보내기
- 브라우저 응답 통제 검증: 인증 재발급, 서버 지정 정산 라벨, 상세·코멘트 저장 실패와 재시도, 교육비 수정 응답 반영, 공유 미설정 발송 차단, 일부·전액 입금, 중복 요청 방지, 목록 스키마 오류 표시, 약관·프로필 저장
- 실제 서버 테스트는 인증 없는 GET과 CORS 확인만 수행했습니다. 테스트를 위해 실제 입금·코멘트·회원 탈퇴를 실행하지 않았습니다.

홈 임시 처리를 제거했습니다. 준비 상태·카드 숨김은 onboarding, 오늘 수업은 schedules/daily, 발송 확인 전 건수는 shares NOT_SENT totalCount를 사용합니다. 조회 실패는 0건·수업 없음·첫 과외로 대체하지 않습니다. 상세 범위는 home.md를 참고합니다.

## 소개서·상품 결제 연결

입력 조회/저장, 승인된 전문의 칸별 수정·길이 모드·복사 기록, 상품 checkout·입금 요청·승인 상태·내역을 실제 API에 연결합니다. 홈·설정에서도 운영 경로로 진입합니다. 자세한 규칙은 introduction-input.md, introduction-diagnosis.md, introduction-draft.md, payment-guide.md, deposit-status.md를 참고합니다.

진단 생성·재생성은 `POST /api/v1/intros/me/generation`에 연결합니다. T-33 과외 임시 저장·복원은 연결했으며 실제 승인 푸시 이벤트는 후속 범위입니다. 이용권 조회·연장은 후속 학생 상세 작업에서 연결합니다. 실제 계정의 이체·입금 요청·관리자 승인은 테스트하지 않습니다.

## 학생 상세·커리큘럼 이용권

학생 상세 조회·공유 설정 저장·다음 사이클 수업료 변경·종료 확정과 이용권 목록·1개월 연장을 운영 경로에 연결합니다. 상세 계약과 경계는 student-detail.md, curriculum.md를 참고합니다. 커리큘럼 생성·수정 API는 없고 상세 curriculum은 서버가 null을 반환하므로 예시 결과를 만들지 않습니다.

## 일정 추가·수정·삭제

일정 시트는 실제 POST/PUT/DELETE /api/v1/events에 연결합니다. 학생별 hasParentLink·40자 메모·종류 코드·shareWithParent를 실제 계약에 맞춰 처리합니다. 저장 후 날짜·달력 갱신, 삭제 확정, 실패 시 입력 유지와 미확인 추가 중복 차단은 schedule-screen.md를 참고합니다.

## 수업 시간 변경

일정의 조율 메뉴에서 실제 수업 참조로 시간 후보를 조회하고 REQUESTED 요청을 저장합니다. TIME_CHANGE 공유를 보낸 뒤 사용자가 보냈어요를 눌렀을 때만 apply를 호출합니다. 취소·SDK 오류는 반영하지 않고, 반영 실패나 응답 유실은 재호출 대신 일정 재조회를 안내합니다. 상세 경계는 time-change.md를 참고합니다.

## T-33 임시 저장·복원

구독 필요 오류(TUTORING402_1)에 실제 checkout 기반 구독 시트를 표시합니다. 입금했어요는 POST /api/v1/tutoring-drafts 하나로 입력 저장과 구독 요청을 처리합니다. 학생 목록은 current 저장본의 실제 상태를 표시하고, 승인된 저장본은 /tutoring/resume/{id}의 초대 단계에서 번호·호칭을 확인한 뒤 전체 payload에 draftId를 붙여 과외를 생성합니다. 다중 교재·초대·설정을 보존하고 변경된 저장본·승인 전 생성을 차단합니다. 자세한 경계는 subscription-sheet.md를 참고합니다.

## 비로그인·세션 만료

재발급까지 인증 오류로 실패하면 보호 API 요청을 중단하고 공통 경계에서 로그인으로 이동합니다. 익명 세션의 반복 갱신을 차단해 화면 재생성으로 인한 인증 루프를 막습니다. 정상 쿠키 복원·일반 권한/통신 오류·학부모 공개 경로는 구분합니다. 검증 범위는 authentication-expiry.md를 참고합니다.
