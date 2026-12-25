import { request, ApiError } from './client';
import { sessionRevision } from './session';
import { getCheckout, getPayment } from './payments';
import { parsePayment } from '@/features/payment-guide/apiModel';
import type { Checkout, PaymentRequest } from '@/features/payment-guide/apiModel';
import {
  parseSavedDraft,
  parseDraftPayload,
  comparablePayload,
} from '@/features/tutoring/savedDraftModel';
import type { SavedTutoringDraft } from '@/features/tutoring/savedDraftModel';
import type { TutoringCreateRequest } from '@/features/tutoring/createModel';
import { isUncertain, markUncertain } from '@/features/lesson-api/recovery';
export type DraftSaved = { draftId: number; studentName: string; paymentRequest: PaymentRequest };
export class UncertainDraftError extends Error {}
export async function deleteTutoringDraft(id: string) {
  const draftId = Number(id);
  if (!/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(draftId))
    throw new Error('저장해 둔 과외를 확인할 수 없어요.');

  const revision = sessionRevision();
  try {
    await request<void>(`/api/v1/tutoring-drafts/${draftId}`, { method: 'DELETE' });
  } catch (error) {
    if (revision !== sessionRevision()) throw error;
    if (
      error instanceof ApiError &&
      error.status < 500 &&
      error.status !== 408 &&
      error.code !== 'TUTORING404_3'
    )
      throw error;
    // 응답이 끊겼거나 다른 화면에서 이미 삭제한 경우 서버 상태로 확인합니다.
    const current = await getCurrentTutoringDraft().catch(() => {
      throw error;
    });
    if (revision !== sessionRevision() || current?.draftId === draftId) throw error;
  }
}

export async function getCurrentTutoringDraft(signal?: AbortSignal) {
  return parseSavedDraft(
    await request<SavedTutoringDraft | null>('/api/v1/tutoring-drafts/current', { signal }),
  );
}
async function recover(
  body: TutoringCreateRequest,
  signal: AbortSignal,
): Promise<DraftSaved | null> {
  const current = await getCurrentTutoringDraft(signal);
  if (
    !current ||
    !current.paymentRequestId ||
    !['PENDING', 'APPROVED'].includes(current.status) ||
    comparablePayload(current.payload) !== comparablePayload(body)
  )
    return null;
  const payment = await getPayment(String(current.paymentRequestId), signal);
  if (payment.product !== 'SUBSCRIPTION' || !['PENDING', 'APPROVED'].includes(payment.status))
    return null;
  return { draftId: current.draftId, studentName: current.studentName, paymentRequest: payment };
}
export async function saveTutoringDraft(
  input: TutoringCreateRequest,
  expected: Checkout,
  signal: AbortSignal,
): Promise<DraftSaved> {
  if (expected.product !== 'SUBSCRIPTION') throw new Error('구독 상품 안내를 다시 확인해 주세요.');
  const { draftId: _, ...withoutId } = input;
  void _;
  const body = parseDraftPayload(withoutId as TutoringCreateRequest),
    key = `tutoring-draft:${comparablePayload(body)}`;
  const existing = await recover(body, signal);
  if (existing) return existing;
  if (isUncertain(key))
    throw new UncertainDraftError(
      '이전 저장 결과를 아직 확인하지 못했어요. 과외를 다시 저장하지 않고 조회만 했습니다.',
    );
  const latest = await getCheckout('SUBSCRIPTION', signal);
  if (latest.pendingRequestId)
    throw new Error('이미 구독 입금을 확인하고 있어요. 기존 입금 상태를 확인해 주세요.');
  if (
    latest.amount !== expected.amount ||
    latest.depositorName !== expected.depositorName ||
    latest.account.bankName !== expected.account.bankName ||
    latest.account.accountNumber !== expected.account.accountNumber ||
    latest.account.accountHolder !== expected.account.accountHolder
  )
    throw new Error('구독 입금 안내가 변경됐어요. 다시 불러온 금액과 계좌를 확인해 주세요.');
  const revision = sessionRevision();
  try {
    const v = await request<DraftSaved>('/api/v1/tutoring-drafts', {
      method: 'POST',
      body,
      signal,
    });
    const payment = parsePayment(v?.paymentRequest);
    if (
      !Number.isSafeInteger(v.draftId) ||
      v.draftId <= 0 ||
      v.studentName !== body.student.name ||
      payment.product !== 'SUBSCRIPTION' ||
      !['PENDING', 'APPROVED'].includes(payment.status)
    )
      throw new Error('과외 저장 결과를 확인하지 못했어요.');
    return { ...v, paymentRequest: payment };
  } catch (error) {
    if (signal.aborted || revision !== sessionRevision()) {
      if (revision === sessionRevision()) markUncertain(key);
      throw error;
    }
    try {
      const saved = await recover(body, signal);
      if (saved) return saved;
    } catch {
      /* 원래 오류를 유지합니다. */
    }
    const known =
      error instanceof ApiError &&
      error.status >= 400 &&
      error.status < 500 &&
      (![408, 409, 429].includes(error.status) || error.code === 'TUTORING409_4');
    if (!known) {
      markUncertain(key);
      throw new UncertainDraftError(
        '과외 저장·입금 요청 결과를 확인하지 못했어요. 다시 확인하면 저장 요청 없이 결과만 조회합니다.',
      );
    }
    throw error;
  }
}
