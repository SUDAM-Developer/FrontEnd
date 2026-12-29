# QA 6~11 디자인·API 재점검

## 기준

- 기준 develop: `1768b58` (#287~#299 병합 뒤)
- 새 브랜치: `fix/qa-6-11-design-api`
- 아직 열려 있는 #301의 날짜·보강·예정 수업 연결 디자인 보완도 포함합니다. #301을 먼저 병합해도 같은 커밋이므로 중복 적용되지 않습니다.
- 최신 [Swagger 원본](https://api.sudam.app/v3/api-docs)의 경로·메서드·필드·상태·오류 계약을 호출 코드와 대조했습니다.
- 피그마의 휴대폰 상태바와 Safari 하단 주소창은 브라우저·운영체제가 그리므로 앱 안에 복제하지 않습니다.
- 실제 계정의 저장·입금·탈퇴·카카오 발송은 하지 않았습니다. 화면 검증은 개발 미리보기 및 명세 형태의 로컬 응답으로 진행했습니다.

## 확인 및 보완

| 구분                     | 확인 범위                                                                            | 이번 보완·유지한 계약                                                                                                                                     |
| ------------------------ | ------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 6. 기록 작성·수정        | 기록 날짜, 지난 숙제 없음, 시작·끝 진도, 미평가, 교재 추가, 저장·수정·초안 갱신 안내 | 날짜 형식과 연결 안내는 #301 포함. 수정 헤더를 작성 화면과 같은 48px 규격으로 맞춤. 없는 숙제 평가는 요청에서 null, 교재 미기록은 progress 빈 배열 유지   |
| 6. 기록 공유             | 근황·숙제 수신 설정, 저장 후 공유, 실제 전송 확인                                    | 설정에 따른 버튼 표시, 공개 문서 경로, 전송 확인 전 발송 완료 처리 금지를 기존 테스트로 확인                                                              |
| 7. 리포트                | deliveries 목록, 상세, 코멘트 조회·저장·초안 재생성, 생성 중·실패·관찰 메모 없음     | 상세의 웹 전용 44px 상단 여백 제거. 빈 변환 문장 영역 숨김 유지                                                                                           |
| 7. 교육비                | 발송 전 조회·수정, 수정 사유, 인정 회차·자동 계산액·이전 미납액                      | 최신 invoice.accountNumber를 사용해 계좌 표시. 예전 응답만 accountLast4로 보완. 청구 없음은 INVOICE404_1만 분리                                           |
| 7. 수입·공유             | 일부·전액 확인, 확인 팝업, 응답 유실·중복 방지, 미입금 재전송                        | 수입 헤더 높이·제목·합계 글자·색을 시안 토큰에 맞춤. 누적 입금액과 추가 입금액 구분, 서버 합계·잔액·상태 사용, PAYMENT_RESEND와 renotifications 흐름 유지 |
| 8. 학부모 리포트         | 공개 리포트·청구·다음 수업·계좌 복사·입금 요청                                       | 제목·요약 카드·본문·구분선·상태 문구를 시안 토큰에 맞춤. 학부모 요청을 실제 입금 완료로 바꾸지 않음                                                       |
| 8. 근황·숙제 링크        | 학부모 근황·숙제, 학생 숙제, 다음 숙제 null                                          | 근황 제목·요약·카드·구분 띠 간격, 확인 버튼 폭·위치 보완. 교사 전용 관찰 메모는 표시하지 않음                                                             |
| 8. 수업 계획·동의        | 기간·단계·교재·소개, 정규/공유 일정 구분, 동의·철회                                  | 계획서 교재를 두 번 표시하던 부분 제거. 진도 표의 시작·완료 열을 맞춤. 공개 응답에 없는 완료 진도는 ‘—’로 표시                                            |
| 8. 보강·캘린더·링크 만료 | 후보 선택·만료·다른 날짜·확정, 비활성 링크, 캘린더                                   | #301의 선택 버튼·확정 화면 디자인 포함. 조회 중 버튼도 같은 하단 안전 영역 사용. 서버 확정 날짜 사용, 확정 후 날짜 요청 숨김 유지                         |
| 9. 설정·프로필           | 모든 메뉴·상태, 이름·과목 수정                                                       | 이름·기타 과목의 서버 필드 오류를 입력칸에 표시. 연결 오류 메시지와 입력값 유지                                                                           |
| 9. 발송 기록             | 보냄·확인함·발송 전 탭, 페이지·빈 상태                                               | 설정 건수는 SENT·CONFIRMED의 totalCount 합계로 조회. 건수를 위해 모든 페이지를 내려받지 않음. 예약 탭은 운영 API에 요청하지 않음                          |
| 9. 소개서·결제·약관      | 초안 편집·복사·재생성, 결제·입금 내역, 구독·이용권, 약관·탈퇴                        | 기존 연동·화면 확인. 고친 입력과 실패 안내 유지, 결제·승인 상태는 서버 응답 사용                                                                          |
| 10. 휴대폰·카카오        | 로그인 콜백·동의 거부, SDK 실패·취소·보냈어요, 설치·푸시                             | 기존 테스트로 토큰 주소 제거·실패 분기·허용 URL·payload 제목/본문 확인. 실제 계정·기기 수신은 아래 별도 항목                                              |
| 11. 오류·환경            | 중복 요청·긴 값·서버 필드 오류·오프라인·접근 거부·토큰 재발급                        | 기존 회귀 테스트 및 이번 프로필 오류 브라우저 확인. 실패 값을 유지하고 응답 확인 전 완료 처리하지 않음                                                    |

## 주요 API 계약 대조

| 기능           | 경로·메서드                                                                                                                                                                   | 확인한 값                                                                                 |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| 기록           | GET /tutorings/{id}/record-form, POST /tutorings/{id}/records, PUT /sessions/{id}/record                                                                                      | nearbyLesson, recordDate, progress, previousHomeworkResult, reportRecalculated            |
| 교재           | POST /tutorings/{id}/textbooks                                                                                                                                                | textbookId, 최대 권수·직접 단위 검증                                                      |
| 리포트         | GET /reports/deliveries, GET /reports/{id}, GET·PUT /reports/{id}/comment, POST /reports/{id}/comment/draft                                                                   | 실제 reportId, reviewed, recordChanged, softenedSentences, 생성 상태                      |
| 교육비·수입    | GET /reports/{id}/invoice, POST /invoices/{id}/adjustments, GET /invoices, POST /invoices/{id}/payments                                                                       | adjustmentReason, accountNumber, calculatedAmount, previousUnpaidAmount, 추가 입금 amount |
| 카카오         | POST /shares, POST /shares/{id}/sent, POST /reports/{id}/send, POST /invoices/{id}/renotifications                                                                            | kind별 확인 API와 문서 주소, 취소 시 미확정                                               |
| 공개 문서      | GET /links/{token}/reports/{id}, GET /links/{token}/invoices/{id}, GET /links/{token}/sessions/{id}/lesson-update·homework, GET /student-links/{token}/sessions/{id}/homework | 인증·쿠키 없이 조회, nextHomework null, 비활성·권한 오류 안내                             |
| 공개 보강·동의 | GET /links/{token}/makeup-requests/{id}, PUT .../answer, POST·DELETE /links/{token}/guardian-consent                                                                          | selectedDate·selectedStartTime, choice·candidateIndex, agreed                             |
| 캘린더         | POST /links/{token}/calendar-subscription, POST /calendar-subscriptions/me·me/reissue                                                                                         | 구독 주소 검증·재발급 분리                                                                |
| 설정           | GET /users/me/settings, PUT /users/me/profile, GET /shares, GET /users/me/withdrawal-check, DELETE /users/me                                                                  | result.name·subjectOther, totalCount, 탈퇴 전 확인 상태                                   |
| 결제·푸시      | /payment-requests 및 /checkout, POST·DELETE /push-tokens                                                                                                                      | 상품·입금 요청 상태, 기기 token 등록·해제                                                 |

위 경로에는 /api/v1 접두어가 붙습니다. 서버가 제공하지 않는 상태·확정 시각·진도를 화면에서 추측하지 않습니다.

## 디자인 근거

- [수업 기록](https://www.figma.com/design/w5d2SduRoPbOa1x0IBAqyW?node-id=1015-34393), [기록 완료](https://www.figma.com/design/w5d2SduRoPbOa1x0IBAqyW?node-id=1015-36329)
- [리포트 상세](https://www.figma.com/design/w5d2SduRoPbOa1x0IBAqyW?node-id=1963-50643), [수입](https://www.figma.com/design/w5d2SduRoPbOa1x0IBAqyW?node-id=1963-48388)
- [학부모 리포트](https://www.figma.com/design/w5d2SduRoPbOa1x0IBAqyW?node-id=1973-29957), [근황 링크](https://www.figma.com/design/w5d2SduRoPbOa1x0IBAqyW?node-id=3008-84486), [수업 계획서](https://www.figma.com/design/w5d2SduRoPbOa1x0IBAqyW?node-id=2061-35161)
- [설정](https://www.figma.com/design/w5d2SduRoPbOa1x0IBAqyW?node-id=2565-24720), [프로필](https://www.figma.com/design/w5d2SduRoPbOa1x0IBAqyW?node-id=1990-27329), [발송 기록](https://www.figma.com/design/w5d2SduRoPbOa1x0IBAqyW?node-id=1990-27593)
- [소개서 편집](https://www.figma.com/design/w5d2SduRoPbOa1x0IBAqyW?node-id=1990-48704), [알림 허용](https://www.figma.com/design/w5d2SduRoPbOa1x0IBAqyW?node-id=1994-28847), [알림 끄기](https://www.figma.com/design/w5d2SduRoPbOa1x0IBAqyW?node-id=1990-47938), [약관](https://www.figma.com/design/w5d2SduRoPbOa1x0IBAqyW?node-id=2565-25244), [탈퇴](https://www.figma.com/design/w5d2SduRoPbOa1x0IBAqyW?node-id=1990-26829)

## 검증

- 자동 테스트 208개 통과: 기록·정산·입금·공유·공개 링크·설정·로그인·푸시·요청 시간 제한·재발급 포함
- 주요 11개 화면을 390px·320px에서 확인: 가로 넘침·실행 예외 없음
- 프로필 서버 이름 오류의 필드 표시, 연결 실패 후 입력 유지 확인
- 실제 기록 수정 컴포넌트의 응답 복원·시작/끝 표시·작은 화면 확인
- 실제 공개 리포트와 계획서의 조회·입금 완료 표시·교재 중복 제거 확인
- 근황·숙제 없음·확인 버튼 폭과 화면 하단 배치 확인
- 타입·린트·포맷·웹 빌드는 최종 코드로 실행

## 실기기·백엔드 확인이 필요한 부분

- 실제 카카오 가입·동의 거부, 전송·카드 도착, 인앱·기본 브라우저 문서 열기
- iOS 홈 화면 앱과 Android의 설치·권한 허용/거부 및 실제 FCM 네 종류 수신
- 30분 경과 뒤 운영 쿠키·CORS를 포함한 실제 로그인 유지: 자동 테스트는 만료·재발급 응답을 재현한 결과
- 알림별 상세 이동은 서버가 명시적 내부 URL을 보낼 때만 가능. 주소가 없으면 홈으로 이동
- 학부모 계획서의 교재 완료 목표 진도는 현재 공개 응답에 없으므로 표시할 값 추가 필요. ‘—’를 임의 숫자로 채우지 않음
- 실제 휴대폰 주소창·키보드·홈 인디케이터에 따른 안전 영역 확인
