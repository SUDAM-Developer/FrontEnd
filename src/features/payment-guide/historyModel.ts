import type { PaymentRequest } from './apiModel';

/** 서버의 최신순을 섹션 안에서도 유지하며 반려 내역도 누락하지 않습니다. */
export function paymentHistoryGroups(items: PaymentRequest[]) {
  return [
    { status: 'PENDING', title: '승인 대기' },
    { status: 'APPROVED', title: '승인 완료' },
    { status: 'REJECTED', title: '확인 못함' },
  ].map((group) => ({
    ...group,
    items: items.filter((item) => item.status === group.status),
  }));
}

/** 서버가 보내는 한국 시각을 기기 시간대에 따라 바꾸지 않습니다. */
export function paymentHistoryDate(value: string) {
  return value.replace('T', ' ').slice(0, 16);
}
