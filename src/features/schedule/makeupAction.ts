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

/**
 * 버튼이 없는 휴강 카드를 눌렀을 때 할 일입니다.
 * 보강을 아직 묻지 않은 미인정 휴강은 후보를 고르고, 학부모 선택을 기다리면 카톡을 다시 보냅니다.
 */
export function makeupTapAction(lesson: ScheduleLesson) {
  if (lesson.status !== 'CANCELED' || makeupResendAction(lesson)) return null;
  const makeup = lesson.makeup;
  if (!makeup) return lesson.cycle.noInCycle === null ? { id: undefined, shareOnly: false } : null;
  if (makeup.status === 'SENT' && makeup.isExpired === false && positiveId(makeup.makeupRequestId))
    return { id: makeup.makeupRequestId, shareOnly: true };
  return null;
}
