import { request } from './client';
import type {
  LessonRef,
  RecordQuery,
  RecordForm,
  UpdateRecordBody,
} from '@/features/lesson-api/model';
import { parseRecordForm, positiveId, recordQuery } from '@/features/lesson-api/model';
const path = (id: number) => `/api/v1/tutorings/${id}`;
export async function getRecordForm(id: number, ref: RecordQuery, signal: AbortSignal) {
  const query = new URLSearchParams(
    Object.entries(recordQuery(ref)).map(([key, value]) => [key, String(value)]),
  );
  return parseRecordForm(await request<RecordForm>(`${path(id)}/record-form?${query}`, { signal }));
}
export type SettlementResult = {
  settled: boolean;
  reportId: number | null;
  invoiceId: number | null;
};
export type RecordSaved = {
  sessionId: number;
  noInCycle: number;
  cycle: { recognizedCount: number; settlementSessionCount: number };
  settlement: SettlementResult;
};
export const saveLessonRecord = (id: number, body: unknown, signal: AbortSignal) =>
  request<RecordSaved>(`${path(id)}/records`, { method: 'POST', body, signal });
export type CancellationSaved = {
  sessionId: number;
  cancelReason: string;
  isRecognized: boolean;
  recognizedCount: number;
  settlementSessionCount: number;
  canRequestMakeup: boolean;
  settlement: SettlementResult;
};
export const cancelLesson = (
  id: number,
  ref: LessonRef,
  cancelReason: string,
  signal: AbortSignal,
) =>
  request<CancellationSaved>(`${path(id)}/cancellations`, {
    method: 'POST',
    body: { ...ref, cancelReason },
    signal,
  });
type MakeupCandidate = { date: string; startTime: string };
export type MakeupSaved = { makeupRequestId: number; canceledSessionId: number };
export const createMakeup = (
  id: number,
  ref: LessonRef,
  candidates: MakeupCandidate[],
  signal: AbortSignal,
) =>
  request<MakeupSaved>(`${path(id)}/makeup-requests`, {
    method: 'POST',
    body: { ...ref, candidates },
    signal,
  });

export async function resendMakeupCandidates(
  tutoringId: number,
  makeupRequestId: number,
  candidates: MakeupCandidate[],
  signal: AbortSignal,
) {
  await request<null>(`${path(tutoringId)}/makeup-requests/${makeupRequestId}/candidates`, {
    method: 'PUT',
    body: { candidates },
    signal,
  });
}

export async function updateLessonRecord(id: number, body: UpdateRecordBody, signal: AbortSignal) {
  if (!positiveId(id)) throw new Error('수정할 회차를 다시 선택해 주세요.');
  const result = await request<{ sessionId: number; reportRecalculated: boolean }>(
    `/api/v1/sessions/${id}/record`,
    { method: 'PUT', body, signal },
  );
  if (result?.sessionId !== id || typeof result.reportRecalculated !== 'boolean')
    throw new Error('수정 결과를 확인할 수 없어요. 일정을 다시 열어 확인해 주세요.');
  return result;
}

export async function addLessonTextbook(
  id: number,
  body: ReturnType<typeof import('@/features/lesson-api/model').textbookInput>,
  signal: AbortSignal,
) {
  if (!positiveId(id)) throw new Error('과외 정보를 확인해 주세요.');
  const value = await request<{ textbookId: number }>(`${path(id)}/textbooks`, {
    method: 'POST',
    body,
    signal,
  });
  if (!positiveId(value?.textbookId))
    throw new Error('추가한 교재 정보를 확인하지 못했어요. 화면을 다시 열어 주세요.');
  return value.textbookId;
}
