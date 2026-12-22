import { request } from './client';
export type HomeTodos = {
  unrecordedSessionCount: number;
  unsentShareCount: number;
  reportToSendCount: number;
  unpaidInvoiceCount: number;
  oldestUnsentShare: {
    shareId: number;
    kind: string;
    sourceId: number | null;
    participantId: number;
  } | null;
  makeupReplyCount: number;
  oldestMakeupReply: { makeupRequestId: number; tutoringId: number } | null;
};
export async function getHomeTodos(signal?: AbortSignal) {
  const v = await request<HomeTodos>('/api/v1/home/todos', { signal });
  if (
    !v ||
    ![
      v.unrecordedSessionCount,
      v.unsentShareCount,
      v.reportToSendCount,
      v.unpaidInvoiceCount,
      v.makeupReplyCount,
    ].every((n) => Number.isSafeInteger(n) && n >= 0) ||
    (v.unsentShareCount === 0 && v.oldestUnsentShare !== null)
  )
    throw new Error('할 일 정보를 확인할 수 없어요.');
  return v;
}
