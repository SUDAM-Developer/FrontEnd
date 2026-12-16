export type ShareKind =
  | 'LESSON_PLAN'
  | 'TIME_CHANGE'
  | 'INVITE'
  | 'INVITE_RESEND'
  | 'LESSON_UPDATE'
  | 'HOMEWORK'
  | 'MAKEUP'
  | 'SETTLEMENT_REPORT'
  | 'PAYMENT_RESEND'
  | 'FIRST_INVOICE';
import { request } from './client';
import { applyTimeChange } from './timeChanges';
import { confirmReportSend } from './reports';
import type { ApiShareResponse, ApiInvoiceItemResponse } from './models';
export const createShare = (
  kind: ShareKind,
  sourceId: number | undefined,
  participantId: number,
  signal?: AbortSignal,
) =>
  request<ApiShareResponse>('/api/v1/shares', {
    method: 'POST',
    signal,
    body: { kind, ...(sourceId === undefined ? {} : { sourceId }), participantId },
  });
export const confirmRenotification = (id: string, signal?: AbortSignal) =>
  request<ApiInvoiceItemResponse>(`/api/v1/invoices/${encodeURIComponent(id)}/renotifications`, {
    method: 'POST',
    signal,
  });

export async function confirmShareSent(id: number, signal?: AbortSignal) {
  if (!Number.isSafeInteger(id) || id <= 0) throw new Error('공유 기록을 확인할 수 없어요.');
  const result = await request<{ shareId: number; status: string; sentAt: string | null }>(
    `/api/v1/shares/${id}/sent`,
    { method: 'POST', signal },
  );
  if (!result || result.shareId !== id || !['SENT', 'VIEWED'].includes(result.status))
    throw new Error('발송 확인 결과를 확인할 수 없어요.');
  return result;
}

/** 사용자가 실제 전송 후 확인한 경우에만 호출합니다. */
export async function confirmShareDelivery(
  kind: ShareKind,
  shareId: number,
  sourceId: number | undefined,
  signal?: AbortSignal,
) {
  if (kind === 'TIME_CHANGE') {
    if (!Number.isSafeInteger(sourceId) || sourceId! <= 0)
      throw new Error('시간 변경 요청을 확인해 주세요.');
    return applyTimeChange(sourceId!, signal);
  }
  if (kind === 'SETTLEMENT_REPORT' || kind === 'PAYMENT_RESEND') {
    if (!Number.isSafeInteger(sourceId) || sourceId! <= 0)
      throw new Error('발송 대상을 확인할 수 없어요.');
    if (kind === 'SETTLEMENT_REPORT') return confirmReportSend(String(sourceId), signal);
    return confirmRenotification(String(sourceId), signal);
  }
  return confirmShareSent(shareId, signal);
}

/** 보냄 확인이 없는 실제 공유 기록 수이며, 만들지 않은 메시지의 수는 아닙니다. */
export async function getUnconfirmedShareCount(signal?: AbortSignal) {
  const result = await request<{ totalCount: number }>(
    '/api/v1/shares?tab=NOT_SENT&page=0&size=1',
    { signal },
  );
  if (!Number.isSafeInteger(result?.totalCount) || result.totalCount < 0)
    throw new Error('카톡 발송 기록 건수를 확인할 수 없어요.');
  return result.totalCount;
}
