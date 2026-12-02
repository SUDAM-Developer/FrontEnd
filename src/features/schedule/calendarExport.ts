import type { ScheduleLesson } from '@/apis/schedules';
const escape = (value: string) =>
  value
    .replaceAll('\\', '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replaceAll(';', '\\;')
    .replaceAll(',', '\\,');
function endDate(lesson: ScheduleLesson) {
  if (lesson.endTime > lesson.startTime) return lesson.date;
  const [year, month, day] = lesson.date.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day + 1)).toISOString().slice(0, 10);
}
export function calendarFile(lessons: ScheduleLesson[]) {
  const stamp = new Date()
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}/, '');
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//SUDAM//Schedule//KO',
    'CALSCALE:GREGORIAN',
    'BEGIN:VTIMEZONE',
    'TZID:Asia/Seoul',
    'BEGIN:STANDARD',
    'DTSTART:19700101T000000',
    'TZOFFSETFROM:+0900',
    'TZOFFSETTO:+0900',
    'TZNAME:KST',
    'END:STANDARD',
    'END:VTIMEZONE',
    ...lessons.flatMap((lesson) => [
      'BEGIN:VEVENT',
      `UID:sudam-${lesson.sessionId ?? `${lesson.scheduleId}-${lesson.originalDate}`}-${lesson.tutoringId}@sudam.app`,
      `DTSTAMP:${stamp}`,
      `DTSTART;TZID=Asia/Seoul:${lesson.date.replaceAll('-', '')}T${lesson.startTime.slice(0, 5).replace(':', '')}00`,
      `DTEND;TZID=Asia/Seoul:${endDate(lesson).replaceAll('-', '')}T${lesson.endTime.slice(0, 5).replace(':', '')}00`,
      `SUMMARY:${escape(`${lesson.studentName} ${lesson.subjectName} 수업`)}`,
      `STATUS:${lesson.status === 'CANCELED' ? 'CANCELLED' : 'CONFIRMED'}`,
      'END:VEVENT',
    ]),
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}
