import { ApiError, request } from './client';
import type { ApiReportResponse, ApiReportInvoiceResponse } from './models';
export type ParentReport = {
  report: ApiReportResponse;
  comment: string;
  invoice: ApiReportInvoiceResponse;
  teacherName: string;
  sentAt: string;
};
export async function getParentReport(token: string, id: string, signal: AbortSignal) {
  if (!token.trim() || !/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id)))
    throw new Error('리포트 링크를 확인해 주세요.');
  const result = await request<ParentReport>(
    `/api/v1/links/${encodeURIComponent(token)}/reports/${id}`,
    { auth: false, credentials: 'omit', signal },
  ).catch((error) => {
    if (
      error instanceof ApiError &&
      ([401, 403].includes(error.status) || error.code === 'PARTICIPANT404_1')
    )
      throw new Error('링크가 만료되었거나 사용할 수 없어요. 선생님께 새 링크를 요청해 주세요.');
    if (error instanceof ApiError && error.status === 404)
      throw new Error('리포트를 찾을 수 없어요. 선생님께 링크를 확인해 주세요.');
    throw error;
  });
  if (
    !result?.report ||
    String(result.report.reportId) !== id ||
    result.report.status !== 'SENT' ||
    !result.report.stats ||
    !Array.isArray(result.report.progress) ||
    !result.invoice ||
    typeof result.teacherName !== 'string' ||
    typeof result.comment !== 'string' ||
    !result.report.period?.startDate ||
    !result.report.period?.endDate ||
    !Number.isSafeInteger(result.invoice.invoiceId) ||
    result.invoice.invoiceId < 1 ||
    !Number.isSafeInteger(result.invoice.amount) ||
    result.invoice.amount < 0 ||
    !Number.isSafeInteger(result.invoice.unitPrice) ||
    result.invoice.unitPrice < 0 ||
    !Number.isSafeInteger(result.invoice.settlementSessionCnt) ||
    result.invoice.settlementSessionCnt < 1 ||
    result.report.progress.some(
      (v) =>
        typeof v.textbookName !== 'string' ||
        typeof v.startLabel !== 'string' ||
        typeof v.endLabel !== 'string',
    )
  )
    throw new Error('리포트 정보를 확인할 수 없어요. 선생님께 링크를 확인해 주세요.');
  return result;
}
