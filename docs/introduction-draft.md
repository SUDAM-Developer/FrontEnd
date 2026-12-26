# 소개서 전문 수정·복사

운영 `/introduction/full`은 GET `/api/v1/intros/me`의 UNLOCKED 상태에서만 전문을 표시한다. 본문이 잠겨 있거나 준비되지 않았다면 예시 초안으로 대체하지 않는다.

- PATCH `/api/v1/intros/me/sections/{sectionKey}`: 칸별 본문 저장, 최대 1,000자. 성공 응답 이후에 편집을 종료하고 초안 배지를 갱신한다. 실패하면 입력을 유지한다.
- PATCH `/api/v1/intros/me/length`: SHORT/NORMAL 저장. 표시할 핵심 칸과 전체 칸은 서버 core 및 sections를 따른다.
- POST `/api/v1/intros/me/copies`: 웹 클립보드 복사 성공 후 복사 기록을 저장한다. 기록 실패는 복사 자체 실패와 구분한다.

칸 제목·순서·전체 길이·권장 길이는 서버 값이다. 복사는 현재 보이는 실제 칸만 포함한다. "다시 만들기"는 직접 고친 내용이 사라진다는 확인 후 `POST /api/v1/intros/me/generation`을 호출한다. 전문 화면에는 입력 정보 수정 버튼이 없다. 승인 후 홈의 '소개서 만들기'는 전문 화면으로 이동하고, 뒤로 가기는 홈(설정에서 연 경우 설정)으로 간다.

`/dev/introduction-draft`의 8칸·핵심 5칸·초안 생성 모의 처리는 시안 비교용이다. 네이티브 클립보드는 아직 미연결이다.
