import { ApiError, request } from './client';
import { parseParentInvoice, parseParentTutoring } from '@/features/parent-links/publicModel';
function root(token: string) {
  if (!token.trim()) throw new Error('학부모 링크를 확인해 주세요.');
  return `/api/v1/links/${encodeURIComponent(token)}`;
}
function invoicePath(token: string, id: string) {
  if (!/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id)))
    throw new Error('교육비 링크를 확인해 주세요.');
  return `${root(token)}/invoices/${id}`;
}
function linkError(error: unknown): never {
  if (
    error instanceof ApiError &&
    ([401, 403].includes(error.status) || error.code === 'PARTICIPANT404_1')
  )
    throw new Error('링크가 만료되었거나 사용할 수 없어요. 선생님께 새 링크를 요청해 주세요.');
  if (error instanceof ApiError && error.status === 404)
    throw new Error('안내를 찾을 수 없어요. 선생님께 링크를 확인해 주세요.');
  throw error;
}
/** 처음 조회하면 서버가 초대 수락을 기록합니다. 교사 화면의 사전 점검에는 호출하지 않습니다. */
export async function getParentTutoring(token: string, signal: AbortSignal) {
  return parseParentTutoring(
    await request<unknown>(root(token), { auth: false, credentials: 'omit', signal }).catch(
      linkError,
    ),
  );
}
export async function getParentInvoice(token: string, id: string, signal: AbortSignal) {
  return parseParentInvoice(
    await request<unknown>(invoicePath(token, id), {
      auth: false,
      credentials: 'omit',
      signal,
    }).catch(linkError),
    id,
  );
}
export async function requestParentConfirmation(token: string, id: string, signal: AbortSignal) {
  return parseParentInvoice(
    await request<unknown>(`${invoicePath(token, id)}/confirm-requests`, {
      method: 'POST',
      auth: false,
      credentials: 'omit',
      signal,
    }).catch(linkError),
    id,
  );
}
/** 이미 동의했으면 서버가 처음 동의 시각을 돌려줍니다. */
export async function agreeGuardianConsent(token: string, signal: AbortSignal) {
  const result = await request<{ agreed: boolean }>(`${root(token)}/guardian-consent`, {
    method: 'POST',
    auth: false,
    credentials: 'omit',
    signal,
  }).catch(linkError);
  if (result?.agreed !== true)
    throw new Error('동의 결과를 확인할 수 없어요. 화면을 다시 열어 주세요.');
}

/** 철회 응답 뒤 공개 조회로 실제 동의 상태를 확인합니다. */
export async function revokeGuardianConsent(token: string, signal: AbortSignal) {
  await request<void>(`${root(token)}/guardian-consent`, {
    method: 'DELETE',
    auth: false,
    credentials: 'omit',
    signal,
  }).catch(linkError);
  const current = await getParentTutoring(token, signal);
  if (current.homeworkConsent.agreed)
    throw new Error('동의 철회 결과를 확인할 수 없어요. 다시 시도해 주세요.');
}
