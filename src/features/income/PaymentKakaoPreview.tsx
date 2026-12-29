import { KakaoFeedCardPreview } from '@/features/sharing/KakaoFeedCardPreview';
import { paymentCardDetails } from '@/features/sharing/message';
import { remainingAmount } from './types';
import type { IncomeInvoice } from './types';

/** 실제 입금 안내 피드의 메시지 구조와 동일하게 표시합니다. */
export function PaymentKakaoPreview({
  invoice,
  buttonLabel = '교육비 보기',
}: {
  invoice: IncomeInvoice;
  buttonLabel?: string | null;
}) {
  const card = paymentCardDetails({
    studentName: invoice.studentName,
    billedAmount: invoice.billedAmount,
    remainingAmount: remainingAmount(invoice),
  });
  return (
    <KakaoFeedCardPreview
      thumbnail="deposit"
      {...card}
      compact
      buttonLabel={buttonLabel}
      testID="payment-kakao-preview"
    />
  );
}
