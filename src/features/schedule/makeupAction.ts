import { makeupRequestToResend, type ScheduleLesson } from '@/apis/schedules';
import { positiveId } from '@/features/lesson-api/model';
import { makeupResendKey, readRecovery } from '@/features/lesson-api/recovery';

export function makeupResendAction(lesson: ScheduleLesson) {
  const eligible = makeupRequestToResend(lesson);
  if (eligible !== null) return { id: eligible, shareOnly: false };
  const makeup = lesson.makeup;
  if (
    lesson.status === 'CANCELED' &&
    makeup?.status === 'SENT' &&
    makeup.isExpired === false &&
    positiveId(makeup.makeupRequestId) &&
    readRecovery<boolean>(makeupResendKey(lesson.tutoringId, makeup.makeupRequestId))
  )
    return { id: makeup.makeupRequestId, shareOnly: true };
  return null;
}
