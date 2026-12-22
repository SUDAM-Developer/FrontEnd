import { positiveId } from '@/features/lesson-api/model';
import { request } from './client';
import { parseEvent } from '@/features/schedule/eventModel';
import type { TeacherEvent } from '@/features/schedule/eventModel';
/** Swagger의 Lesson 이름 충돌을 백엔드 DailyScheduleResponse DTO와 대조했습니다. */
export type ScheduleStudent = { tutoringId: number; studentName: string; hasParentLink?: boolean };
export type CalendarDay = {
  date: string;
  lessons: { tutoringId: number; canceled: boolean; makeup: boolean }[];
  lessonCount: number;
  eventCategories: string[];
};
export type MonthlySchedule = {
  yearMonth: string;
  today: string;
  students: ScheduleStudent[];
  days: CalendarDay[];
};
export type ScheduleLesson = {
  sessionId: number | null;
  scheduleId: number | null;
  originalDate: string;
  date: string;
  startTime: string;
  endTime: string;
  tutoringId: number;
  studentName: string;
  subjectName: string;
  gradeLabel?: string | null;
  regularSchedules?: { dayOfWeek: number; startTime: string; endTime: string }[];
  sessionType: 'REGULAR' | 'MAKEUP' | 'EXTRA';
  status: 'SCHEDULED' | 'COMPLETED' | 'CANCELED';
  hasRecord: boolean;
  timeChanged: boolean;
  pendingTimeChange: boolean;
  cancelReason: string | null;
  makeup: {
    makeupRequestId: number;
    status: 'SENT' | 'SELECTED' | 'OTHER_DATE_REQUESTED';
    isExpired: boolean;
  } | null;
  cycle: {
    cycleNo: number;
    noInCycle: number | null;
    recognizedCount: number;
    settlementSessionCount: number;
    startsNewCycle: boolean;
    isPredicted: boolean;
  };
  action: string;
};
export function makeupRequestToResend(lesson: ScheduleLesson) {
  const { makeup } = lesson;
  if (lesson.status !== 'CANCELED' || !positiveId(makeup?.makeupRequestId)) return null;
  if (
    makeup.status === 'OTHER_DATE_REQUESTED' ||
    (makeup.status === 'SENT' && makeup.isExpired === true)
  )
    return makeup.makeupRequestId;
  return null;
}

export type DailySchedule = {
  date: string;
  isToday: boolean;
  events: TeacherEvent[];
  sessions: ScheduleLesson[];
  upcoming: ScheduleLesson[];
};
export const getMonthlySchedule = (yearMonth: string, signal?: AbortSignal) =>
  request<MonthlySchedule>(`/api/v1/schedules/monthly?yearMonth=${encodeURIComponent(yearMonth)}`, {
    signal,
  });
export async function getDailySchedule(date: string, signal?: AbortSignal) {
  const v = await request<DailySchedule>(
    `/api/v1/schedules/daily?date=${encodeURIComponent(date)}`,
    { signal },
  );
  if (!v || !Array.isArray(v.events)) throw new Error('날짜별 일정을 확인할 수 없어요.');
  return { ...v, events: v.events.map(parseEvent) };
}
