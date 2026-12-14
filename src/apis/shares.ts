export type ShareKind =
  | 'INVITE'
  | 'INVITE_RESEND'
  | 'LESSON_UPDATE'
  | 'HOMEWORK'
  | 'MAKEUP'
  | 'SETTLEMENT_REPORT'
  | 'PAYMENT_RESEND';
import { request } from './client';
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
export const confirmRenotification = (id: string) =>
  request<ApiInvoiceItemResponse>(`/api/v1/invoices/${encodeURIComponent(id)}/renotifications`, {
    method: 'POST',
  });
