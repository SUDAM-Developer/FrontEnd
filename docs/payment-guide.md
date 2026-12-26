# T-31 결제·입금 안내

운영 `/payment?product=BUNDLE|CURRICULUM_PASS|SUBSCRIPTION`은 GET `/api/v1/payment-requests/checkout`으로 상품·가격·입금자명·실제 계좌를 조회한다. 결제 금액과 총 결제 금액은 모두 서버 amount를 사용한다. 설정에서 상품별 진입과 입금 내역을 연결한다.

실제 이체 후 입금했어요를 누르면 안내를 재조회하고 POST `/api/v1/payment-requests`에 `{product}`만 전송한다. 계좌·금액·입금자명이 바뀌면 전송을 중단하고 안내 재조회를 제공한다. 같은 상품의 pendingRequestId가 있으면 기존 요청으로 이동한다. POST 응답 유실 시에도 재조회로 기존 요청을 복원하며 자동으로 POST를 반복하지 않는다.

성공하면 입금 안내 화면에 머물며 토스트를 보여 준다. 다시 눌러도 요청을 반복하지 않는다. 요청 성공은 승인·전문 잠금 해제를 뜻하지 않는다. 클립보드에는 서버의 실제 계좌를 복사하고 성공한 뒤에만 성공 안내를 표시한다.

`/dev/payment-guide`의 12,900원·총 교육비 375,000원·마스킹 계좌는 사용자 요청에 따른 시안 예시로만 유지한다. 운영 화면은 해당 예시를 사용하지 않는다. T-33 임시 저장·복원은 subscription-sheet.md, 이용권 연장은 curriculum.md의 운영 흐름을 사용한다.
