import { useKakaoShare } from '@/features/sharing/useKakaoShare';
import { Tabs } from 'expo-router';
import { IncomeScreen } from '@/features/income/IncomeScreen';
import { loadIncome, incomeInvoice } from '@/features/income/apiData';
import { useApiResource } from '@/hooks/useApiResource';
import { confirmPayment } from '@/apis/billing';
export default function Screen() {
  const sharing = useKakaoShare();
  const { state, retry } = useApiResource(loadIncome);
  return (
    <>
      <Tabs.Screen options={{ headerShown: false }} />
      <IncomeScreen
        state={state}
        onRetry={retry}
        onShareInvoice={async (invoice) => {
          await sharing.share({
            kind: 'PAYMENT_RESEND',
            sourceId: Number(invoice.id),
            recipients: invoice.parents ?? [],
          });
          retry();
        }}
        onResend={async (id, participantId) => {
          await sharing.share({
            kind: 'PAYMENT_RESEND',
            sourceId: Number(id),
            recipients: [{ participantId }],
          });
          retry();
        }}
        onConfirmPayment={async (id, amount) => {
          const result = await confirmPayment(id, amount);
          retry();
          return incomeInvoice(result.item);
        }}
      />
      {sharing.dialog}
    </>
  );
}
