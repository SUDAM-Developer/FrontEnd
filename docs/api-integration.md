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

정산 리포트·수업 근황·학부모용 다음 숙제·보강 후보에 피드 템플릿을 연결했습니다. 대상을 선택하고 서버에서 공유 내용을 준비한 뒤, 사용자가 다시 버튼을 눌러 SDK 공유 창을 엽니다. 받은 사람이 열어볼 공개 정산 리포트와 보강 링크를 사용합니다. 근황·숙제는 메시지 본문으로 전달하며 링크 루트는 개인정보를 조회하지 않는 안내 화면입니다.

설정이 없어도 화면을 발송 완료로 바꾸던 LocalSentProvider와 임시 처리를 제거했습니다. 공유 취소·SDK 오류·이미지 조회 실패에는 리포트 발송 확인 API를 호출하지 않습니다. 리포트는 SDK 호출 성공 뒤 기존 서버 계약에 따라 /send를 호출하고 서버를 다시 조회합니다. SDK 호출 자체는 실제 메시지 전송 완료를 보증하지 않습니다.

초대의 수업 계획서 조회 API와 독립 청구 링크 조회 API가 없어 초대·입금 안내 재전송은 차단합니다. 수업 근황·보강의 수신자 ID는 과외 생성 응답(메모리) 또는 해당 과외 청구·리포트 응답에서만 얻습니다. 어떤 곳에서도 ID를 얻을 수 없으면 임의로 만들지 않고 안내합니다. 현재 백엔드 HOMEWORK 공유는 학부모만 허용하므로 학생 발송으로 표시하지 않습니다.

상세 연결 범위·환경 설정·검증은 `kakao-sharing.md`를 참고합니다.

## 미확정 사항

1. Swagger에서 ReportDeliveryListResponse.items가 약관 Item(code/agreedAt)을 참조하는 문제는 공개 백엔드 dev 브랜치의 실제 DTO로 확인했습니다. 목록은 reportId, tutoringId, studentName, settlementMonth(YearMonth), status, sentAt, viewedAt, createdAt입니다. 기간은 상세 API로 조회합니다. 목록 건수만큼 상세 요청이 추가되므로 목록 API에 기간을 포함하면 요청을 줄일 수 있습니다.
2. 리포트 상세의 발송·열람 시각도 목록 응답을 함께 조회해 표시합니다. 시각이 null이면 미발송·미열람 상태로 표시합니다.
3. 약관 원문 문서·URL은 Swagger에 없습니다. 동의 저장 API는 연결했으나 확정 문서는 별도로 연결해야 합니다.
4. 학생 목록에서 저장해 둔 과외(승인 대기·승인 완료)를 조회하는 API가 없어 실제 화면에는 수업 중인 학생만 표시합니다. 자세한 내용은 docs/students.md에 있습니다.
5. 홈·일정·과외 생성·휴강·보강 조회/저장 API는 현재 명세에 없습니다. 기존 미연동 화면까지 실제 저장된 화면으로 취급하지 않습니다.
6. 기록 조회·저장은 실제 회차 참조와 서버 교재 ID로 연결했습니다. Swagger의 교재 이름 충돌은 백엔드 DTO로 대조했습니다. 임시 교재 ID는 저장하지 않습니다.

## 검증

- 타입 검사, ESLint, Prettier 검사
- 웹 내보내기
- 브라우저 응답 통제 검증: 인증 재발급, 서버 지정 정산 라벨, 상세·코멘트 저장 실패와 재시도, 교육비 수정 응답 반영, 공유 미설정 발송 차단, 일부·전액 입금, 중복 요청 방지, 목록 스키마 오류 표시, 약관·프로필 저장
- 실제 서버 테스트는 인증 없는 GET과 CORS 확인만 수행했습니다. 테스트를 위해 실제 입금·코멘트·회원 탈퇴를 실행하지 않았습니다.
