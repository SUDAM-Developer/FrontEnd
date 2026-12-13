import { getTutorings } from '@/apis/tutorings';
import type { ApiTutoringItem } from '@/apis/models';
import type { StudentsData } from './types';

const DAYS = ['월', '화', '수', '목', '금', '토', '일'];

/** 시작 시각이 같은 요일을 한 줄로 묶습니다. 예: "월 · 수 · 금 18:00" */
export function scheduleLines(schedules: ApiTutoringItem['schedules']) {
  const daysByTime = new Map<string, string[]>();
  for (const { dayOfWeek, startTime } of schedules) {
    const day = DAYS[dayOfWeek - 1];
    if (!day) throw new Error('수업 요일을 확인할 수 없어요.');
    daysByTime.set(startTime, [...(daysByTime.get(startTime) ?? []), day]);
  }
  return [...daysByTime].map(([time, days]) => `${days.join(' · ')} ${time}`);
}

export async function loadStudents(signal: AbortSignal): Promise<StudentsData> {
  const result = await getTutorings(signal);
  if (!Array.isArray(result.items)) throw new Error('학생 목록 응답 형식을 확인할 수 없어요.');
  return {
    // TODO: 저장해 둔 과외(승인 대기·승인 완료) 조회 API가 나오면 연결합니다.
    drafts: [],
    students: result.items.map((item) => ({
      id: String(item.tutoringId),
      name: item.studentName,
      description: [item.gradeLabel, item.subjectName].filter(Boolean).join(' · '),
      schedules: scheduleLines(item.schedules),
      completedSessions: item.cycle.recognizedCount,
      totalSessions: item.cycle.settlementSessionCount,
      parentAccepted: item.parentStatus === 'ACCEPTED',
    })),
  };
}
