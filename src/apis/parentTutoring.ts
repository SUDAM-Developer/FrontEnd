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
