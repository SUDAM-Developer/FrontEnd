import { useCallback, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { ReportDetailScreen } from '@/features/report/ReportDetailScreen';
import { invoiceFee, loadReportComment, loadReportDetail } from '@/features/report/apiData';
import { useApiResource } from '@/hooks/useApiResource';
import { ApiState } from '@/components/ApiState';
import { regenerateReportComment, saveReportComment } from '@/apis/reports';
import { adjustInvoice } from '@/apis/billing';

import { useKakaoShare } from '@/features/sharing/useKakaoShare';
import { CAN_PREVIEW } from '@/config/review';
import { ReportDetailPreview } from '@/features/report/ReportDetailPreview';

import type { ReportDetail } from '@/features/report/types';
const back = () => {
  if (router.canGoBack()) router.back();
  else router.replace('/reports');
};
export default function ReportDetailPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  // 개발·검토 빌드에서만 예시 상세를 보여 줍니다(/dev/report의 샘플 항목).
  if (CAN_PREVIEW && id?.startsWith('preview-')) return <ReportDetailPreview id={id} />;
  return <ReportDetailRoute />;
}
function ReportDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const load = useCallback((signal: AbortSignal) => loadReportDetail(id, signal), [id]);
  const loadComment = useCallback((signal: AbortSignal) => loadReportComment(id, signal), [id]);
  const { state, retry } = useApiResource(load, { keepData: true });
  const sharing = useKakaoShare();
  const [fee, setFee] = useState<{
    reportId: string;
    base: ReportDetail['fee'];
    value: ReportDetail['fee'];
  } | null>(null);
  if (state.status !== 'ready')
    return (
      <ApiState
        message={state.status === 'error' ? state.message : undefined}
        onRetry={state.status === 'error' ? retry : undefined}
      />
    );
  const currentFee =
    fee?.reportId === id && fee.base === state.data.data.fee ? fee.value : state.data.data.fee;
  return (
    <>
      <ReportDetailScreen
        key={id}
        report={{
          ...state.data.data,
          fee: currentFee,
        }}
        onBack={back}
        parents={state.data.parents}
        onLoadComment={loadComment}
        onRegenerateComment={(signal) => regenerateReportComment(id, signal)}
        onSaveComment={(text) => saveReportComment(id, text)}
        onSaveFee={
          state.data.invoiceId
            ? async (edit, signal) => {
                const invoice = await adjustInvoice(
                  state.data.invoiceId!,
                  edit.total,
                  edit.reason,
                  signal,
                );
                setFee({
                  reportId: id,
                  base: state.data.data.fee,
                  value: invoiceFee(invoice),
                });
              }
            : undefined
        }
        onSend={async (_comment, participantId) => {
          if (!participantId) throw new Error('공유할 학부모가 연결되어 있지 않아요.');
          await sharing.share({
            kind: 'SETTLEMENT_REPORT',
            reportSummary: {
              studentName: state.data.data.studentName,
              completedSessions: state.data.data.stats.completedSessions,
              totalSessions: state.data.data.stats.totalSessions,
              homeworkRate: state.data.data.stats.homeworkRate,
              fee: currentFee,
            },
            sourceId: Number(id),
            recipients: state.data.parents.filter((v) => v.participantId === participantId),
          });
          retry();
        }}
      />
      {sharing.dialog}
    </>
  );
}
