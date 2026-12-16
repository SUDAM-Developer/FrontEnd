import { request, ApiError } from './client';
import type {
  ApiInvoiceListResponse,
  ApiPaymentConfirmResponse,
  ApiReportInvoiceResponse,
} from './models';
const invoicePath = (id: string) => `/api/v1/invoices/${encodeURIComponent(id)}`;
export const getInvoices = (signal?: AbortSignal) =>
  request<ApiInvoiceListResponse>('/api/v1/invoices', { signal });
type PaymentAttempt = {
  amount: number | undefined;
  key: string;
  pending?: Promise<ApiPaymentConfirmResponse>;
};
const attempts = new Map<string, PaymentAttempt>();
/** amount는 누적 총액이 아닌 추가 입금액입니다. 불확실한 실패의 재시도에는 같은 키를 재사용합니다. */
export function confirmPayment(
  id: string,
  amount?: number,
  signal?: AbortSignal,
): Promise<ApiPaymentConfirmResponse> {
  // 운영 서버의 CORS·명세가 지원하는 중복 방지 키를 기본으로 사용합니다.
  if (process.env.EXPO_PUBLIC_PAYMENT_IDEMPOTENCY_ENABLED === 'false') {
    return request<ApiPaymentConfirmResponse>(`${invoicePath(id)}/payments`, {
      method: 'POST',
      body: amount === undefined ? undefined : { amount },
      signal,
    });
  }
  let attempt = attempts.get(id);
  if (attempt && attempt.amount !== amount)
    return Promise.reject(
      new Error(
        '이전 입금 확인 결과를 먼저 다시 확인해 주세요. 먼저 이전에 확인한 금액으로 재시도해 주세요.',
      ),
    );
  if (attempt?.pending) return attempt.pending;
  if (!attempt) {
    if (!globalThis.crypto?.randomUUID)
      return Promise.reject(
        new Error('입금 요청을 안전하게 준비하지 못했어요. 최신 브라우저에서 다시 시도해 주세요.'),
      );
    attempt = { amount, key: globalThis.crypto.randomUUID() };
    attempts.set(id, attempt);
  }
  const current = attempt;
  const pending = request<ApiPaymentConfirmResponse>(`${invoicePath(id)}/payments`, {
    method: 'POST',
    body: amount === undefined ? undefined : { amount },
    signal,
    idempotencyKey: current.key,
  })
    .then((result) => {
      if (attempts.get(id) === current) attempts.delete(id);
      return result;
    })
    .catch((error: unknown) => {
      // 유효성·권한 오류는 서버가 저장하지 않았습니다. 처리 중·네트워크·서버 오류는 키를 보존합니다.
      if (
        error instanceof ApiError &&
        error.status >= 400 &&
        error.status < 500 &&
        ![408, 409, 429].includes(error.status) &&
        error.code !== 'IDEMPOTENCY422_1'
      ) {
        if (attempts.get(id) === current) attempts.delete(id);
      }
      throw error;
    })
    .finally(() => {
      current.pending = undefined;
    });
  current.pending = pending;
  return pending;
}
export const adjustInvoice = (id: string, amount: number, reason: string, signal?: AbortSignal) =>
  request<ApiReportInvoiceResponse>(`${invoicePath(id)}/adjustments`, {
    method: 'POST',
    body: { amount, reason },
    signal,
  });
