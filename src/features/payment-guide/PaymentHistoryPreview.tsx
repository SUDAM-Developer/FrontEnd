import { useState } from 'react';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { CAN_PREVIEW } from '@/config/review';
import { PaymentHistoryScreen } from './PaymentHistoryScreen';
import { DepositStatusScreen } from '@/features/deposit-status/DepositStatusScreen';
import { paymentView } from './apiModel';
import type { PaymentRequest } from './apiModel';

export function PaymentHistoryPreview() {
  const { state } = useLocalSearchParams<{ state?: string }>();
  const router = useRouter();
  const [selected, setSelected] = useState<number | null>(null);
  if (!CAN_PREVIEW) return <Redirect href="/home" />;
  const items: PaymentRequest[] =
    state === 'empty'
      ? []
      : [
          {
            paymentRequestId: 1,
            product: 'SUBSCRIPTION',
            productName:
              state === 'long' ? '긴 상품 이름과 추가 이용권을 포함한 구독 결제 내역' : '구독',
            amount: 49000,
            depositorName: state === 'long' ? '입금자이름이아주긴선생님' : '박소현',
            status: 'PENDING',
            requestedAt: '2026-12-23T01:41:00',
            processedAt: null,
          },
          {
            paymentRequestId: 2,
            product: 'CURRICULUM_PASS',
            productName: '커리큘럼 이용권',
            amount: 9900,
            depositorName: '박소현',
            status: 'PENDING',
            requestedAt: '2026-12-22T22:36:00',
            processedAt: null,
          },
          {
            paymentRequestId: 3,
            product: 'BUNDLE',
            productName: '소개서 전문 + 커리큘럼',
            amount: 12900,
            depositorName: '박소현',
            status: 'APPROVED',
            requestedAt: '2026-12-22T22:36:00',
            processedAt: '2026-12-23T10:00:00',
          },
        ].map(
          (item) =>
            ({
              ...item,
              status:
                state === 'approved' ? 'APPROVED' : state === 'rejected' ? 'REJECTED' : item.status,
            }) as PaymentRequest,
        );
  const current = items.find((item) => item.paymentRequestId === selected);
  const back = () => router.replace('/dev/settings');
  if (current)
    return (
      <DepositStatusScreen
        data={paymentView(current)}
        onBack={() => setSelected(null)}
        onHome={back}
        onOpenIntroduction={back}
        onRequestAgain={back}
        showIntroduction={current.product === 'BUNDLE'}
      />
    );
  return (
    <PaymentHistoryScreen
      items={items}
      onBack={back}
      onHome={back}
      onOpenStatus={setSelected}
      onRefresh={() => {}}
    />
  );
}
