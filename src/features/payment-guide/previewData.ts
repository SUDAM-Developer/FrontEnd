import type { PaymentGuideData } from './types';
/** 두 금액은 사용자 확인대로 시안 값을 유지합니다. 실제 청구·이체 정보가 아닙니다. */
export const paymentGuidePreviewData: PaymentGuideData = {
  title: '소개서 전문 + 커리큘럼',
  products: [
    {
      id: 'introduction',
      title: '소개서 전문',
      description: '바로 열려요 · 길이 2가지, 칸별 고치기, 복사',
    },
    {
      id: 'curriculum',
      title: '커리큘럼 이용권 1회',
      description: '학생 문의가 오면 커리큘럼 · 수업 계획서 · 승인일부터 1개월 (연장 1회)',
    },
  ],
  productPrice: 12900,
  transferAmount: 375000,
  payerName: '한서윤',
  account: {
    bankName: '카카오뱅크',
    displayNumber: '3333-**-******',
    holderName: '수담(김나연)',
    clipboardText:
      '미리보기 계좌 문구 · 실제 이체에 사용하지 마세요: 카카오뱅크 3333-**-****** 수담(김나연)',
  },
  instructions:
    '입금 후 [입금했어요]를 눌러 주세요. 수담이 통장을 확인하고 승인하면 알림과 함께 바로 열려요. 확인이 안 되면 카톡으로 연락드려요. 한 달 안에 학생 문의가 없으면 이용권을 한 번 연장할 수 있어요. 환불은 없어요.',
};
