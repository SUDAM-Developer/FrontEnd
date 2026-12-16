import { request } from './client';
import { sessionRevision } from './session';
import { lessonRef, positiveId } from '@/features/lesson-api/model';
import type { LessonRef } from '@/features/lesson-api/model';
import { parseTimeOptions, parseTimeChange } from '@/features/lesson-api/timeChangeModel';
import type { TimeOptions, TimeChange } from '@/features/lesson-api/timeChangeModel';
import {
  isUncertain,
  markUncertain,
  readRecovery,
  saveRecovery,
} from '@/features/lesson-api/recovery';
const root = (id: number) => {
  if (!positiveId(id)) throw new Error('수업을 다시 선택해 주세요.');
  return `/api/v1/tutorings/${id}`;
};
export async function getTimeChangeOptions(id: number, ref: LessonRef, signal: AbortSignal) {
  const query = new URLSearchParams(Object.entries(lessonRef(ref)).map(([k, v]) => [k, String(v)]));
  return parseTimeOptions(
    await request<TimeOptions>(`${root(id)}/time-change-options?${query}`, { signal }),
  );
}
export class TimeChangeNotSubmittedError extends Error {}
export async function requestTimeChange(
  id: number,
  ref: LessonRef,
  startTime: string,
  signal: AbortSignal,
) {
  let options: TimeOptions;
  try {
    options = await getTimeChangeOptions(id, ref, signal);
  } catch (error) {
    throw new TimeChangeNotSubmittedError(
      error instanceof Error && !(error instanceof TypeError)
        ? error.message
        : '시간 목록을 다시 확인하지 못했어요. 잠시 후 다시 시도해 주세요.',
    );
  }
  if (!options.hasAcceptedParent)
    throw new TimeChangeNotSubmittedError('학부모님이 초대를 수락하면 보낼 수 있어요.');
  if (!options.options.includes(startTime))
    throw new TimeChangeNotSubmittedError(
      '선택한 시간을 더 이상 사용할 수 없어요. 시간 목록을 다시 불러와 주세요.',
    );
  const result = parseTimeChange(
    await request<TimeChange>(`${root(id)}/time-changes`, {
      method: 'POST',
      body: { ...lessonRef(ref), startTime },
      signal,
    }),
  );
  if (
    result.status !== 'REQUESTED' ||
    result.date !== options.date ||
    result.afterStartTime.slice(0, 5) !== startTime ||
    result.beforeStartTime.slice(0, 5) !== options.startTime.slice(0, 5)
  )
    throw new Error('시간 변경 요청을 확인할 수 없어요. 일정을 다시 확인해 주세요.');
  return result;
}
export const timeChangeOutcome = (id: number) =>
  readRecovery<TimeChange>(`time-change-result:${id}`);
export const timeChangeUncertain = (id: number) => isUncertain(`time-change-apply:${id}`);
/** 반영은 반복 호출할 수 없습니다. 실패·응답 유실 후에는 일정 확인을 요구합니다. */
export async function applyTimeChange(id: number, signal?: AbortSignal) {
  if (!positiveId(id)) throw new Error('시간 변경 요청을 확인해 주세요.');
  const prior = timeChangeOutcome(id);
  if (prior?.status === 'APPLIED') return prior;
  if (timeChangeUncertain(id))
    throw new Error('반영 결과를 먼저 일정에서 확인해 주세요. 다시 반영하지 않습니다.');
  const revision = sessionRevision();
  try {
    const v = parseTimeChange(
      await request<TimeChange>(`/api/v1/time-changes/${id}/apply`, { method: 'POST', signal }),
      id,
    );
    if (v.status !== 'APPLIED')
      throw new Error('수업 시간이 반영되지 않았어요. 일정을 다시 확인해 주세요.');
    saveRecovery(`time-change-result:${id}`, v);
    return v;
  } catch (error) {
    if (revision === sessionRevision()) markUncertain(`time-change-apply:${id}`);
    throw error;
  }
}
