# T-16 학생 목록

## 화면

- 저장해 둔 과외가 있으면 신규 학생 / 기존 학생으로 나누고, 없으면 수업 중만 표시합니다.
- `StudentsScreen`의 `grouping="status"`는 승인 대기 / 승인 완료 / 수업 중으로 묶고 인원을 표시하는 시안입니다. 실제 탭은 기본값 `origin`을 사용합니다.
- 요일은 시작 시각이 같은 것끼리 한 줄로 묶습니다.
- 상단 + 버튼은 새 과외 시작 시트를 엽니다. 바로 과외 만들기는 T-04(`/tutoring/operation`)로 이동합니다.

## 현재 연결 범위

- 수업 중인 학생은 `GET /api/v1/tutorings?status=ACTIVE`로 조회합니다. Swagger의 Item이 약관 항목을 참조해 백엔드 dev의 `TutoringListResponse`로 필드를 확인했습니다.
- 저장해 둔 과외의 조회 API가 없어 승인 대기·승인 완료·반려 카드는 미리보기에서만 보입니다. 이어서 만들기는 T-08(`/tutoring/invite`)로 이동하지만 저장한 값을 불러오지는 않습니다.
- 학생 정보로 커리큘럼 받기는 T-26 화면이 없어 준비 중 안내를 표시합니다.
- 동의 대기 태그, 빈 상태, 로딩, 오류는 확정 시안이 없습니다.

## 미리보기

개발·검토용 빌드에서만 열립니다.

- `/dev/students`: 신규 학생 / 기존 학생 (Figma 2101:29519)
- `/dev/students?grouping=status`: 승인 대기 / 승인 완료 / 수업 중 (Figma 2053:48191)
- `/dev/students?state=active|empty|loading|error|long`

운영 학생 카드에 학부모 초대 재발송 버튼을 연결했습니다. 과외 상세의 receivers에서 현재 학부모를 조회하고 INVITE_RESEND로 공유를 생성합니다. 실제 전송 후 보냈어요 확인을 눌러야 발송 확인을 저장합니다.
