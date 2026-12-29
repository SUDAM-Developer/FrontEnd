# 카카오 발송 카드 및 공개 링크 디자인 재점검

12/24 추가 시안과 실제 카카오 수신 카드(2026-12-30 QA)를 기준으로 비교했습니다.

- [정산 리포트 발송 카드](https://www.figma.com/design/w5d2SduRoPbOa1x0IBAqyW?node-id=3008-64363): 실제 리포트 상세·교육비 모델의 학생명, 회차, 숙제 수행률, 청구액을 사용하여 피드 B형 및 미리보기에 반영합니다. 청구가 없다면 요약 금액은 추가하지 않습니다. 선불일 때만 다음 회차 교육비라고 표시합니다.
- [입금 안내 썸네일](https://www.figma.com/design/w5d2SduRoPbOa1x0IBAqyW?node-id=3017-85209): 800×400 Figma 원본 공개 이미지 적용. 일부 입금 후 공유와 재전송 시 실제 청구액·미입금액을 보여 주며 CTA를 구분합니다.
- [숙제 안내](https://www.figma.com/design/w5d2SduRoPbOa1x0IBAqyW?node-id=3007-63861), [교육비 안내](https://www.figma.com/design/w5d2SduRoPbOa1x0IBAqyW?node-id=3008-84366), [수업 근황](https://www.figma.com/design/w5d2SduRoPbOa1x0IBAqyW?node-id=3008-84486): 공통 제목·구분 영역·일러스트·카드·버튼 배치 재정리. 금융 상태와 공개 조회 API는 유지합니다.
- 수업 근황의 공개 코멘트 데이터가 없으므로 비공개 관찰 메모를 노출하지 않고 빈 상태를 표시합니다. 실제 코멘트를 보이려면 서버 공개 응답에 동의된 공개 필드가 있어야 합니다.
- 카카오톡 수신 카드의 글꼴·배경·여백·헤더 표현은 카카오 SDK가 렌더링합니다. 기본 Feed B형(itemContent/profileText/items/sum)으로 데이터와 구조를 개선하되 시안과 동일한 노란색 헤더를 보장하지 않습니다. 실제 카카오 앱 재발송 및 필요한 경우 등록된 사용자 정의 템플릿 확인이 남았습니다. 출처: https://developers.kakao.com/docs/ko/message-template/common
- 개발 미리보기: /dev/components (정산 리포트 카드), /dev/income (일부 입금·재전송), /dev/public-document?kind=homework|invoice|lesson-update. 예시 데이터만 사용하며 실제 발송 또는 이체하지 않습니다.
