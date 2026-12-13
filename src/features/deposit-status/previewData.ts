import type { DepositStatusData } from './types';
/** 시안 검토용이며 실제 입금·승인 정보가 아닙니다. */
export const depositStatusPreviewData: Omit<DepositStatusData, 'state'> = {
  amount: 12900,
  productName: '소개서 전문 + 커리큘럼',
  payerName: '한서윤',
  requestedAtLabel: '10월 3일 오후 2:10',
  approvedAtLabel: '10월 3일 오후 3:02',
};
