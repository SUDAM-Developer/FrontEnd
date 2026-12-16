# 학부모 수업 계획서 및 보강 날짜 선택

## 보강 링크

백엔드 ShareLinkFactory와 같은 `/l/{token}/makeup-requests/{makeupRequestId}` 경로를 제공한다. 선생님 로그인 화면이나 하단 탭을 거치지 않는다.

- GET `/api/v1/links/{token}/makeup-requests/{makeupRequestId}`
- PUT 같은 경로: `{ choice: "CANDIDATE", candidateIndex }` 또는 `{ choice: "OTHER_DATE" }`

Authorization·쿠키 없이 링크 토큰으로 요청하며, 401에서 선생님 토큰 재발급이나 로그인 이동을 하지 않는다. 공통 클라이언트에 선택적인 credentials 옵션만 추가했으며 기존 로그인·토큰 재발급 요청의 기본 include 설정은 유지한다.

조회 API는 링크를 처음 열 때 학부모 초대 수락 처리를 할 수 있다. 실제 계정의 링크는 테스트에 사용하지 않았다. 백엔드 SecurityConfig에서 링크 API의 로그인 예외를 확인했고, sudam.app의 PUT CORS 허용도 OPTIONS로 확인했다.

## 후보와 상태

후보는 최대 3개이고 배열 위치가 아닌 서버 index로 전송한다. 만료는 서버 isExpired 값을 사용한다. 날짜·요일은 날짜 값에서 계산하며, 시안의 고정 요일 문구를 사용하지 않는다. 실제 링크에서는 날짜를 미리 선택하지 않고 학부모가 직접 선택해야 확정 버튼을 활성화한다.

SENT는 후보 선택 화면, SELECTED는 이미 일정 확정 화면, OTHER_DATE_REQUESTED는 요청 완료 화면으로 표시한다. 답변 완료 상태는 후보 만료보다 우선한다. 모두 만료된 SENT에서는 다른 날짜 요청만 가능하다. 일부 만료된 후보는 선택할 수 없다.

저장 중에는 선택과 중복 클릭을 막는다. 실패하면 서버 상태를 다시 조회해 만료·중복 답변·응답 유실을 확인하고, 여전히 선택 가능한 상태면 입력을 유지해 재시도할 수 있게 한다. 응답이 잘못됐거나 링크가 만료된 경우 예시 데이터나 빈 목록으로 바꾸지 않는다.

서버 응답에는 휴강 사유와 확정된 후보 상세가 없다. 실제 화면에서 선생님 사정으로 단정하거나 확정 날짜를 추정하지 않는다. 조회 로딩은 300ms 이상 지연될 때 표시하고, 저장 중은 시안처럼 버튼 로딩을 표시한다.

## 수업 계획서

운영 `/l/{token}`은 GET /api/v1/links/{token}로 선생님·과목·학생, 반복 일정, 교재 이름, 정산 회차·선후불, 다가오는 수업, 숙제 알림 동의 현재 상태를 표시합니다. 첫 조회 시 서버가 초대 수락을 기록합니다. Authorization·쿠키·로그인 복원 요청 없이 토큰으로 조회합니다.

서버의 plan은 아직 null입니다. 기간·단계별 목표·교재 완료 진도·선생님 소개를 예시로 채우지 않습니다. 해당 필드가 확정되면 기존 LessonPlanScreen 표시 모델로 연결할 수 있습니다. 숙제 알림 동의 변경 API가 없어 현재 값만 읽기 전용으로 표시합니다. Swagger의 TextbookItem·Upcoming 이름 충돌은 실제 ParentTutoringResponse 내부 DTO(교재 name, 다가오는 수업 type/date/startTime)로 대조했습니다.

## 학부모 교육비 안내

`/l/{token}/invoices/{invoiceId}`에서 GET 같은 API 경로로 교육비·잔액·입금 상태·전체 입금 계좌를 조회합니다. 마스킹 번호로 전체 계좌를 만들지 않으며 숫자·계좌가 잘못된 응답은 안내 오류로 처리합니다. 계좌 복사는 Clipboard 성공 후에만 성공을 표시합니다.

입금 대기·일부 입금이며 잔액이 있을 때만 ‘입금했어요’를 제공합니다. POST /api/v1/links/{token}/invoices/{id}/confirm-requests 성공 응답을 표시하고, 중복 요청·응답 유실 시 GET 재조회로 확인 대기·완료 상태를 복원합니다. 요청을 입금 완료로 간주하지 않습니다. 처리 중 중복 클릭을 차단하고 화면 종료 시 취소합니다. 공개 API는 모두 auth=false·credentials=omit입니다.

## 미리보기

- `/dev/parent-lesson-plan`: L-07 수업 계획서, `updated=0`은 수정 알림 숨김
- `/dev/parent-makeup`: 보강 날짜 선택
- `state=other`: 다른 날짜 요청 선택
- `state=loading`: 저장 중 버튼 로딩
- `state=fetch-loading`: 지연 조회 로딩
- `state=confirmed`: 이미 확정
- `state=expired`: 후보 모두 만료
- `state=partial`: 일부 후보 만료
- `state=requested`: 다른 날짜 요청 완료
- `state=error`: 조회 실패 후 재시도
- `scenario=error`: 첫 저장 실패 후 선택 유지·재시도

CAN_PREVIEW가 허용하는 개발·검토용 빌드에서만 예시를 표시한다. 실제 링크에는 예시 데이터나 UI 상태 쿼리를 적용하지 않는다. 예시 날짜는 시안 확인용이며 실제 유효한 후보가 아니다. 휴대폰 상태 표시줄과 브라우저 주소 영역은 그리지 않는다.

## 검증

타입·ESLint·Prettier·웹 빌드 및 자동 테스트 통과. 브라우저에서 공개 링크 경로의 API 응답을 통제해 인증·쿠키 미전송, 후보 인덱스, 다른 날짜 요청, 실패 재시도, 409 중복 답변, 400 후보 만료 갱신, 만료 링크·잘못된 성공 응답, 선택 상태 접근성, 계획서 읽기 전용, 320px 모바일·PC 배치를 확인했다. 실제 서버 보강 저장은 수행하지 않았다.

## 보강 답변 API 경로

조회는 `GET /api/v1/links/{token}/makeup-requests/{id}`, 답변은 `PUT /api/v1/links/{token}/makeup-requests/{id}/answer`를 사용합니다. 후보 확정과 다른 날짜 요청 모두 답변 경로로 보냅니다.
