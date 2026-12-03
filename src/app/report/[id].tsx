import { useCallback, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { ReportDetailScreen } from '@/features/report/ReportDetailScreen';
import { invoiceFee, loadReportComment, loadReportDetail } from '@/features/report/apiData';
import { useApiResource } from '@/hooks/useApiResource';
import { ApiState } from '@/components/ApiState';
import { saveReportComment, confirmReportSend } from '@/apis/reports';
import { adjustInvoice } from '@/apis/billing';
import { createShare } from '@/apis/shares';
import { isKakaoShareReady, prepareKakaoShare, openKakaoShare } from '@/utils/kakaoShare';
import { useLocalSent } from '@/features/report/LocalSentProvider';
import type { ReportDetail } from '@/features/report/types';
const back = () => {
  if (router.canGoBack()) router.back();
  else router.replace('/reports');
};
export default function ReportDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const load = useCallback((signal: AbortSignal) => loadReportDetail(id, signal), [id]);
  const loadComment = useCallback((signal: AbortSignal) => loadReportComment(id, signal), [id]);
  const { state, retry } = useApiResource(load);
  const { sentAt, markSent } = useLocalSent();
  const [fee, setFee] = useState<{ reportId: string; value: ReportDetail['fee'] } | null>(null);
  if (state.status !== 'ready')
    return (
      <ApiState
        message={state.status === 'error' ? state.message : undefined}
        onRetry={state.status === 'error' ? retry : undefined}
      />
    );
  return (
    <ReportDetailScreen
      key={id}
      report={{
        ...state.data.data,
        fee: fee?.reportId === id ? fee.value : state.data.data.fee,
        // 화면에서만 발송 완료로 처리한 리포트는 발송 완료(읽기 전용)로 보여 줍니다.
        ...(id in sentAt && state.data.data.status !== 'sent'
          ? { status: 'sent' as const, sentAt: sentAt[id] }
          : {}),
      }}
      onBack={back}
      parents={state.data.parents}
      onLoadComment={loadComment}
      onSaveComment={(text) => saveReportComment(id, text)}
      onSaveFee={async (edit, signal) => {
        const invoice = await adjustInvoice(state.data.invoiceId, edit.total, edit.reason, signal);
        setFee({ reportId: id, value: { ...invoiceFee(invoice), editReason: edit.reason } });
      }}
      onSend={async (_comment, participantId) => {
        // TODO: 카카오톡 공유 준비 전에는 서버에 알리지 않고 화면에서만 발송 완료로 바꿉니다.
        if (!isKakaoShareReady()) {
          markSent(id);
          back();
          return;
        }
        if (!participantId) throw new Error('공유할 학부모가 연결되어 있지 않아요.');
        await prepareKakaoShare();
        const share = await createShare('SETTLEMENT_REPORT', Number(id), participantId);
        openKakaoShare(share);
        await confirmReportSend(id);
        back();
      }}
    />
  );
}
