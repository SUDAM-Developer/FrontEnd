import type { ScheduleLesson } from '@/apis/schedules';

export type FirstLesson = {
  studentName: string;
  description: string;
  dateLabel: string;
  cycleLabel: string;
  invited: boolean;
};

const days = ['일', '월', '화', '수', '목', '금', '토'];

/** 다가오는 수업 정보가 온전할 때만 카드에 씁니다. */
export function firstLesson(
  lesson: ScheduleLesson | null | undefined,
  invited: boolean,
): FirstLesson | null {
  const date = lesson?.date?.match(/^\d{4}-(\d{2})-(\d{2})$/);
  const count = lesson?.cycle?.settlementSessionCount;
  if (!lesson?.studentName || !date || !/^\d{2}:\d{2}/.test(lesson.startTime) || !count)
    return null;
  const day = days[new Date(`${lesson.date}T00:00:00Z`).getUTCDay()];
  return {
    studentName: lesson.studentName,
    description: [lesson.gradeLabel, lesson.subjectName].filter(Boolean).join(' '),
    dateLabel: `${Number(date[1])}월 ${Number(date[2])}일 (${day}) ${lesson.startTime.slice(0, 5)}`,
    cycleLabel: `${count}회차마다 정산`,
    invited,
  };
}
