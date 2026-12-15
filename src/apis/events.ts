import { request, ApiError } from './client';
import { sessionRevision } from './session';
import { eventBody, parseEvent } from '@/features/schedule/eventModel';
import type { TeacherEvent } from '@/features/schedule/eventModel';
import type { ScheduleEventInput } from '@/features/schedule/AddScheduleSheet';
import { isUncertain, markUncertain } from '@/features/lesson-api/recovery';
export class UncertainEventError extends Error {}
const path = (id: number) => {
  if (!Number.isSafeInteger(id) || id <= 0) throw new Error('일정을 다시 선택해 주세요.');
  return `/api/v1/events/${id}`;
};
export async function saveEvent(v: ScheduleEventInput, signal: AbortSignal, id?: number) {
  const revision = sessionRevision();
  const body = eventBody(v);
  const key = `event-create:${JSON.stringify(body)}`;
  if (id === undefined && isUncertain(key))
    throw new UncertainEventError(
      '이전 일정 저장 결과를 먼저 확인해 주세요. 같은 일정을 다시 추가할 수 없어요.',
    );
  try {
    const result = parseEvent(
      await request<TeacherEvent>(id === undefined ? '/api/v1/events' : path(id), {
        method: id === undefined ? 'POST' : 'PUT',
        body,
        signal,
      }),
    );
    if (id !== undefined && result.eventId !== id)
      throw new Error('수정된 일정을 확인할 수 없어요.');
    return result;
  } catch (error) {
    if (revision !== sessionRevision()) throw error;
    const definitive =
      error instanceof ApiError &&
      error.status >= 400 &&
      error.status < 500 &&
      ![408, 429].includes(error.status);
    if (!definitive) {
      if (id === undefined) markUncertain(key);
      throw new UncertainEventError(
        '저장 결과를 확인하지 못했어요. 다시 저장하기 전에 달력에서 확인해 주세요.',
      );
    }
    throw error;
  }
}
export async function deleteEvent(id: number, signal: AbortSignal) {
  await request<null>(path(id), { method: 'DELETE', signal });
}
