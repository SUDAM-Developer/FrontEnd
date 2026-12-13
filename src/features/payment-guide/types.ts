export type PaymentGuideData = {
  title: string;
  products: { id: string; title: string; description: string }[];
  productPrice: number;
  transferAmount: number;
  payerName: string;
  account: {
    bankName: string;
    displayNumber: string;
    holderName: string;
    /** 실제 연결에서는 서버가 확인한 복사용 계좌를 전달합니다. 마스킹 표시값에서 복원하지 않습니다. */
    clipboardText?: string;
  };
  instructions: string;
};
