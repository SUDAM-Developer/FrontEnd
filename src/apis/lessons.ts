import { request } from './client';
import type { LessonRef, RecordForm } from '@/features/lesson-api/model';
import { parseRecordForm } from '@/features/lesson-api/model';
const path = (id: number) => `/api/v1/tutorings/${id}`;
export async function getRecordForm(id: number, ref: LessonRef, signal: AbortSignal) {
  const query = new URLSearchParams(
    Object.entries(ref).map(([key, value]) => [key, String(value)]),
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
export type MakeupSaved = { makeupRequestId: number; canceledSessionId: number };
export const createMakeup = (
  id: number,
  ref: LessonRef,
  candidates: { date: string; startTime: string }[],
  signal: AbortSignal,
) =>
  request<MakeupSaved>(`${path(id)}/makeup-requests`, {
    method: 'POST',
    body: { ...ref, candidates },
    signal,
  });
