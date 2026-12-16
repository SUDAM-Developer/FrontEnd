# 커리큘럼 이용권

설정의 커리큘럼 이용권과 연장 행, 학생 상세 및 새 과외 시작 시트에서 `/curriculum`으로 이동한다. GET `/api/v1/users/me/settings`의 curriculumPass.items·availableCount·hasPendingRequest로 사용 전·사용 완료·만료·사용 학생·기한·연장 여부를 표시한다. items가 누락되면 빈 목록이나 0개로 대체하지 않고 오류를 표시한다.

서버 extendable=true이며 AVAILABLE·extended=false인 이용권만 1개월 연장을 안내한다. 사용자가 확정하면 최신 설정을 조회해 해당 passId가 여전히 연장 가능한지 확인한 뒤 POST `/api/v1/curriculum-passes/{passId}/extensions`를 한 번 호출한다. 본문은 없다. 성공 응답의 ID·extended·extendable을 검증하고 전체 목록을 다시 조회한다. 서버가 연장 후의 실제 기한을 결정하며 프론트에서 날짜를 계산하지 않는다.

응답 유실이나 저장 오류를 연장 성공으로 처리하지 않고 자동 POST 재시도를 하지 않는다. 최신 목록 재조회로 실제 연장 여부를 확인하게 한다. 이미 사용·만료·연장된 이용권에는 연장 버튼을 제공하지 않는다. 대기 중 입금 내역과 CURRICULUM_PASS 결제 안내는 기존 운영 경로로 연결한다.

현재 Swagger에 커리큘럼 생성·조회·수정 API는 없다. backend TutoringDetailService도 curriculum을 null로 반환한다. 이용권 구매·보유를 커리큘럼 생성 성공으로 표시하지 않는다. T-26 학생 상담 정보 입력·커리큘럼 결과·커리큘럼에서 과외 만들기는 후속 범위다. T-33의 일반 과외 임시 저장·복원은 별도로 연결하며 subscription-sheet.md를 참고한다.

자동 테스트와 브라우저에서 보유·사용·빈 목록, 연장 확정 전 요청 미발생, 최신 상태 확인, 다른 ID 차단, 연장 후 기한, 실패·응답 유실 후 중복 연장 차단, 필드 누락의 오류 처리를 검증한다. 실계정의 이용권 연장은 수행하지 않는다.
