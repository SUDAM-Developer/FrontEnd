import { request } from './client';
/** Swagger의 Lesson 이름 충돌을 백엔드 DailyScheduleResponse DTO와 대조했습니다. */
export type ScheduleStudent = { tutoringId: number; studentName: string };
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
  makeup: unknown;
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
export type DailySchedule = {
  date: string;
  isToday: boolean;
  events: unknown[];
  sessions: ScheduleLesson[];
  upcoming: ScheduleLesson[];
};
export const getMonthlySchedule = (yearMonth: string, signal?: AbortSignal) =>
  request<MonthlySchedule>(`/api/v1/schedules/monthly?yearMonth=${encodeURIComponent(yearMonth)}`, {
    signal,
  });
export const getDailySchedule = (date: string, signal?: AbortSignal) =>
  request<DailySchedule>(`/api/v1/schedules/daily?date=${encodeURIComponent(date)}`, { signal });
