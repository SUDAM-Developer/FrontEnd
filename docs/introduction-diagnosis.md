# T-30 소개서 진단·미리보기

운영 `/introduction/diagnosis`는 GET `/api/v1/intros/me`와 GET `/api/v1/payment-requests/checkout?product=BUNDLE`을 사용한다. 칸 수·작성 상태·비교 비율·공개 본문·가격을 실제 응답에서 가져온다. 없는 비교 건수나 비율을 시안 수치로 채우지 않는다.

잠긴 본문은 서버에서 null이어야 한다. 클라이언트도 isLocked=true인 본문을 제거하고 LockedContent만 표시한다. 승인된 상태는 전문 화면으로 이동한다. 기존 승인 대기 요청이 있으면 그 ID의 입금 상태 화면으로 이동한다.

진단 생성·재생성 API는 없다. 결과가 없으면 연결 준비 안내와 입력 수정·재조회만 제공하며 예시 결과를 생성하지 않는다. 생성 중·생성 실패는 별도 안내하고 저장된 결과가 있으면 그 결과임을 알린다. 조회 실패는 오류·재시도로 표시한다.

`/dev/introduction-diagnosis`는 기존 시안 비교용으로만 유지한다.
