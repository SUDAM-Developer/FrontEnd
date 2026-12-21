# T-03 프로필 입력

새 T-03 SVG 기준으로 프로필 화면을 분리했습니다.

- 공통 TextInput, Chip, ActionButton, Loading 및 디자인 토큰 재사용
- 이름: 앞뒤 공백 제거 기준 2~10자. 초과 입력도 유지하며 주황색 입력·테두리와 “글자 수가 초과되었어요” 안내를 즉시 표시. 빈 값·한 글자·공백만·10자 초과 입력 시 완료 비활성화
- 과목: 선택 사항(별표 없음), 복수 선택 및 해제 가능. '기타'를 고르면 내용을 입력해야 함. 이름의 별표는 파란색. 390px 시안에서는 한 줄 배치, 작은 화면에서는 줄바꿈
- 완료: 유효한 이름이면 활성화(과목은 선택, '기타'를 골랐다면 내용 필요). 로컬 상태를 반영하고 수업 단계 선택(T-23, `/lesson-step`)으로 이동
- 설정의 수정은 내 정보 관리(`/settings/profile`, `docs/settings.md`)로 분리. 가입을 마친 사용자가 `/profile`을 열면 그 화면으로 이동
- 저장 중: 공통 로딩 및 버튼 점 표시, 입력·과목 선택·중복 제출 차단
- 저장 실패: 입력 유지 및 재시도 안내. 완료 버튼으로 재시도
- 저장: `POST /api/v1/users/me/profile` (`saveProfile`)
- T-23: `시작하기`를 누르면 `PUT /api/v1/users/me/onboarding-stage`로 단계를 저장합니다. 첫 과외 준비(`PREPARING`)는 소개서(`/introduction`), 이미 과외 중(`TEACHING`)은 `/tutoring/operation`으로 이동합니다. 실패하면 선택을 유지하고 다시 시도합니다. 뒤로 가기는 방금 입력한 프로필(`/profile?from=lesson-step`)을 다시 열고 `PUT`으로 고칩니다.

## 개발 미리보기

- `/dev/profile`: 빈 입력 및 검증
- `/dev/profile?scenario=loading`: 김나연·영어 선택. 완료 시 3초간 저장 중 표시 후 `/dev/lesson-step` 이동
- `/dev/profile?scenario=error`: 첫 저장 실패 후 완료 버튼 재시도 시 성공
- `/dev/lesson-step`: 서버 저장 없이 T-23 확인

시나리오의 지연·오류는 개발 경로에만 있으며 production은 실제 프로필 경로로 전환됩니다.
