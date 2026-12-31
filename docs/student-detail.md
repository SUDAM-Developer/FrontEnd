# T-17 학생 상세

학생 목록의 ‘학생 상세 보기’에서 `/student/{tutoringId}`로 이동한다. GET `/api/v1/tutorings/{tutoringId}`의 학생·현재 사이클·정산 조건·예정 수업료·변경 이력·교재의 최근 진도·공유 설정·수신 상태·반복 일정·다음 수업·보강 상태를 표시한다. 조회 실패·잘못된 ID는 오류와 재시도로 처리하고 예시 학생으로 대체하지 않는다. 교사의 전체 입금 계좌는 인증이 필요한 상세에서만 표시한다.

Swagger Student/Policy/TextbookItem/Settings 이름 충돌로 상세 응답 일부가 과외 생성 DTO를 가리킨다. 실제 백엔드 dev `TutoringDetailResponse.java`, `TutoringDetailService.java`로 필드를 확인했다. 예를 들어 학생은 subjects 배열 대신 subjectName, 교재는 textbookId·lastPosition·ended, 현재 정책은 unitPrice·account를 내려준다.

## 저장 동작

- PATCH `/api/v1/tutorings/{id}/settings`: parentUpdateFrequency·homeworkNotifyEnabled·unpaidReminderEnabled만 전송한다. Swagger getter인 anyField는 전송하지 않는다. 숙제 알림은 운영 유형 분류와 분리한다. 저장 설정이 수신자의 동의를 대신하지 않는다.
- PUT `/api/v1/tutorings/{id}/student-phone`: '받는 사람' 학생 줄의 번호 추가·수정에서 숫자 11자리 `phone`만 전송한다. 번호가 없는 학생은 서버가 receivers에 넣지 않으므로 '초대 안함 · 번호 추가' 줄을 화면에서 그린다. 저장 후 상세를 다시 조회해 받는 사람만 갱신한다.
- POST `/api/v1/tutorings/{id}/policies`: 10,000~10,000,000원의 정수 tuitionFee만 전송한다. 다음 사이클 적용 및 기존 예정 정책 덮어쓰기를 사전에 안내한다. 성공 후 상세를 다시 조회해 예정 정책과 변경 이력을 갱신한다. 현재 사이클 금액을 로컬에서 변경하지 않는다.
- POST `/api/v1/tutorings/{id}/end`: 서버 endPreview의 마지막 교육비·환불액을 확인한 뒤 종료를 확정한다. createFinalReport는 사용자의 선택값이며, 인정 회차가 없으면 false다. 환불 자동 이체는 하지 않는다. 성공 후 상세 재조회로 ENDED 상태를 확인한다.

저장 중에는 중복 저장·관련 조작을 차단하고, 요청 종료·이탈 시 취소한다. 실패나 응답 유실은 성공으로 표시하지 않는다. 작성한 입력을 화면에 유지하되 재전송은 막고 최신 상태 재조회를 제공한다. 종료된 과외에는 변경·재종료 동작을 제공하지 않는다. 초대 다시 보내기는 기존 공통 카카오 공유와 ‘보냈어요’ 확인 경계를 사용한다.

## 미연동

커리큘럼 생성·수정 API는 현재 없으며 backend detail의 curriculum은 null이다. 예시 본문을 넣지 않고 안내 및 이용권 관리 경로만 제공한다. 교재 추가·학생 프로필 수정·상세에서의 시간 변경은 이번 범위가 아니다. 일정·기록 화면은 기존 운영 경로에서 사용한다.

## 검증

자동 테스트에서 ID 검증·실제 DTO 필드·정수 수업료 범위·종료 금액·정확한 요청 경로/본문을 확인한다. 브라우저에서 실제 상세, 공유 설정 저장·복귀, 다음 사이클 금액, 확정 전 종료 요청 미발생, 종료 후 편집 차단, 조회·저장 오류, 잘못된 주소, 빈 교재·수신자·일정, 320px 배치를 검사한다. 서버 데이터를 변경하는 실제 요청은 실행하지 않는다.

## 끈 링크 다시 발급

진행 중 과외의 `LINK_REVOKED` 받는 사람에게 역할별 ‘링크 다시 발급’ 버튼을 표시합니다.
`POST /api/v1/tutorings/{tutoringId}/participants/{participantId}/link`를 본문 없이 호출하고,
성공 응답에 토큰이 있다고 가정하지 않고 학생 상세를 다시 조회합니다.
기존 링크는 계속 무효이며 초대 수락·보호자 동의 상태는 서버 응답을 그대로 사용합니다.
새 링크는 ‘초대 링크 다시 보내기’에서 공유하며, 보호자 동의 대상 학생의 초대 제한도 유지합니다.
중복 클릭은 제출 잠금으로 막고 종료한 과외에는 재발급을 표시하지 않습니다.
실패하면 오류 안내와 다시 불러오기를 제공해 실제 상태를 확인합니다.
