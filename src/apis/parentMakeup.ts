import { ApiError, request } from './client';
import { parseParentMakeup, validAnswer } from '@/features/parent-links/makeupModel';
import type { ParentMakeupAnswer } from '@/features/parent-links/makeupModel';
function path(token: string, id: string) {
  if (!token.trim() || !/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id)))
    throw new Error('링크 주소를 확인해 주세요. 선생님께 새 링크를 요청할 수 있어요.');
  return `/api/v1/links/${encodeURIComponent(token)}/makeup-requests/${encodeURIComponent(id)}`;
}
export function parentLinkError(error: unknown): Error {
  if (error instanceof ApiError) {
    if (error.code === 'PARTICIPANT404_1' || error.status === 401 || error.status === 403)
      return new Error('링크가 만료되었거나 사용할 수 없어요. 선생님께 새 링크를 요청해 주세요.');
    if (error.status === 404)
      return new Error('보강 정보를 찾을 수 없어요. 선생님께 링크를 확인해 주세요.');
  }
  return error instanceof Error ? error : new Error('연결이 불안정해요. 다시 시도해 주세요.');
}
export async function getParentMakeup(token: string, id: string, signal?: AbortSignal) {
  try {
    return parseParentMakeup(
      await request<unknown>(path(token, id), { auth: false, credentials: 'omit', signal }),
    );
  } catch (error) {
    throw parentLinkError(error);
  }
}
export async function answerParentMakeup(
  token: string,
  id: string,
  answer: ParentMakeupAnswer,
  signal: AbortSignal,
) {
  if (!validAnswer(answer)) throw new Error('날짜를 다시 골라 주세요.');
  const body =
    answer.choice === 'OTHER_DATE'
      ? { choice: answer.choice }
      : { choice: answer.choice, candidateIndex: answer.candidateIndex };
  const result = parseParentMakeup(
    await request<unknown>(`${path(token, id)}/answer`, {
      method: 'PUT',
      body,
      auth: false,
      credentials: 'omit',
      signal,
    }),
  );
  if (result.status !== (answer.choice === 'CANDIDATE' ? 'SELECTED' : 'OTHER_DATE_REQUESTED'))
    throw new Error('답변 처리 결과를 다시 확인해 주세요.');
  return result;
}
