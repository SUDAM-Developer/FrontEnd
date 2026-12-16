import type { DailySchedule, ScheduleLesson } from '@/apis/schedules';
import type { HomeLesson } from './types';
const days = ['월', '화', '수', '목', '금', '토', '일'];
export function parseHomeDaily(value: DailySchedule, date: string) {
  if (
    !value ||
    value.date !== date ||
    !Array.isArray(value.sessions) ||
    value.sessions.some(
      (s) =>
        !s ||
        !Number.isSafeInteger(s.tutoringId) ||
        s.tutoringId <= 0 ||
        !s.studentName ||
        typeof s.subjectName !== 'string' ||
        s.date !== date ||
        !['SCHEDULED', 'COMPLETED', 'CANCELED'].includes(s.status) ||
        typeof s.hasRecord !== 'boolean' ||
        !s.cycle ||
        !Number.isInteger(s.cycle.recognizedCount) ||
        s.cycle.recognizedCount < 0 ||
        !Number.isInteger(s.cycle.settlementSessionCount) ||
        s.cycle.settlementSessionCount < 1 ||
        s.cycle.settlementSessionCount > 20 ||
        (s.cycle.noInCycle !== null &&
          (!Number.isInteger(s.cycle.noInCycle) || s.cycle.noInCycle < 1)) ||
        !/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(s.startTime) ||
        !/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(s.endTime),
    )
  )
    throw new Error('오늘 수업 정보를 확인할 수 없어요. 다시 시도해 주세요.');
  return value;
}
export function homeLesson(s: ScheduleLesson): HomeLesson {
  const finished = s.hasRecord || s.status === 'COMPLETED';
  const regular = s.regularSchedules;
  if (regular != null && !Array.isArray(regular))
    throw new Error('정규 수업 시간을 확인할 수 없어요.');
  const schedule = regular?.length
    ? regular
        .map((v) => {
          if (
            !v ||
            !days[v.dayOfWeek - 1] ||
            !/^([01]\d|2[0-3]):[0-5]\d$/.test(v.startTime) ||
            !/^([01]\d|2[0-3]):[0-5]\d$/.test(v.endTime)
          )
            throw new Error('정규 수업 시간을 확인할 수 없어요.');
          return `${days[v.dayOfWeek - 1]} ${v.startTime} ~ ${v.endTime}`;
        })
        .join(' · ')
    : `${s.startTime.slice(0, 5)} ~ ${s.endTime.slice(0, 5)}`;
  return {
    id: `${s.tutoringId}:${s.sessionId ?? s.scheduleId}:${s.originalDate}:${s.startTime}`,
    studentName: s.studentName,
    description: [s.gradeLabel, s.subjectName].filter(Boolean).join(' · '),
    schedule,
    sessionNumber: s.cycle.noInCycle,
    completedCount: s.cycle.recognizedCount,
    totalCount: s.cycle.settlementSessionCount,
    source: s,
    recordable: !finished && s.status !== 'CANCELED' && s.action === 'RECORD',
    statusLabel:
      s.status === 'CANCELED'
        ? '휴강'
        : finished
          ? '기록 완료'
          : s.sessionType === 'MAKEUP'
            ? '보강'
            : s.sessionType === 'EXTRA'
              ? '추가 수업'
              : undefined,
    progressNote:
      s.status === 'CANCELED'
        ? '휴강한 수업이에요.'
        : finished
          ? '기록한 수업이에요.'
          : s.cycle.isPredicted
            ? '예상 회차예요. 기록을 저장하면 실제 회차가 확정돼요.'
            : undefined,
    timeLabel: s.timeChanged
      ? `오늘 ${s.startTime.slice(0, 5)} ~ ${s.endTime.slice(0, 5)} · 시간 변경`
      : undefined,
  };
}
