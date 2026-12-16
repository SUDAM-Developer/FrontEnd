import { request } from './client';
import { parseCheckout, parsePayment } from '@/features/payment-guide/apiModel';
import type { Product, Checkout, PaymentRequest } from '@/features/payment-guide/apiModel';
const path = '/api/v1/payment-requests';
export async function getCheckout(product: Product, signal?: AbortSignal) {
  return parseCheckout(
    await request<Checkout>(`${path}/checkout?product=${product}`, { signal }),
    product,
  );
}
export async function getPayment(id: string, signal?: AbortSignal) {
  if (!/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id)))
    throw new Error('입금 확인 주소를 확인해 주세요.');
  return parsePayment(await request<PaymentRequest>(`${path}/${id}`, { signal }), id);
}
export async function getPaymentHistory(signal?: AbortSignal) {
  const items = await request<PaymentRequest[]>(path, { signal });
  if (!Array.isArray(items)) throw new Error('입금 내역을 확인할 수 없어요.');
  return items.map((v) => parsePayment(v));
}
/** 서버가 같은 상품의 PENDING 요청을 재사용합니다. 승인 완료로 로컬 전환하지 않습니다. */
export async function requestPayment(expected: Checkout, signal: AbortSignal) {
  const latest = await getCheckout(expected.product, signal);
  if (latest.pendingRequestId)
    return matchingPayment(expected.product, latest.pendingRequestId, signal);
  if (
    latest.amount !== expected.amount ||
    latest.account.bankName !== expected.account.bankName ||
    latest.account.accountNumber !== expected.account.accountNumber ||
    latest.account.accountHolder !== expected.account.accountHolder ||
    latest.depositorName !== expected.depositorName
  )
    throw new Error('결제 안내가 변경됐어요. 다시 불러온 금액과 계좌를 확인해 주세요.');
  try {
    const result = parsePayment(
      await request<PaymentRequest>(path, {
        method: 'POST',
        body: { product: expected.product },
        signal,
      }),
    );
    if (result.product !== expected.product) throw new Error('입금 요청의 상품을 확인해 주세요.');
    return result;
  } catch (error) {
    if (signal.aborted) throw error;
    try {
      const current = await getCheckout(expected.product, signal);
      if (current.pendingRequestId)
        return await matchingPayment(expected.product, current.pendingRequestId, signal);
    } catch {
      /* 원래 요청 오류를 유지합니다. */
    }
    throw error;
  }
}

async function matchingPayment(product: Product, id: number, signal: AbortSignal) {
  const result = await getPayment(String(id), signal);
  if (result.product !== product) throw new Error('기존 입금 요청의 상품을 확인할 수 없어요.');
  return result;
}
