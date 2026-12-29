import { getCurrentTutoringDraft } from '@/apis/tutoringDrafts';
import { apiMessage } from '@/hooks/useApiResource';
import { getEndedTutorings, getTutorings } from '@/apis/tutorings';
import type { ApiTutoringItem } from '@/apis/models';
import type { StudentsData } from './types';
import { gradeName, subjectNames } from '@/features/tutoring/savedDraftModel';
import type { TutoringCreateRequest } from '@/features/tutoring/createModel';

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

/** 저장해 둔 입력의 학년·과목. 예: "고1 · 영어" */
function draftDescription({
  gradeLevel,
  gradeOther,
  subjects,
  subjectOther,
}: TutoringCreateRequest['student']) {
  return [
    gradeName(gradeLevel, gradeOther),
    ...subjects.map((v) => (v === 'OTHER' ? (subjectOther ?? '기타') : subjectNames[v])),
  ].join(' · ');
}

export async function loadStudents(signal: AbortSignal): Promise<StudentsData> {
  const [active, ended, saved] = await Promise.allSettled([
    getTutorings(signal),
    getEndedTutorings(signal),
    getCurrentTutoringDraft(signal),
  ]);
  if (active.status === 'rejected') throw active.reason;
  if (ended.status === 'rejected') throw ended.reason;
  const result = active.value;
  const draft = saved.status === 'fulfilled' ? saved.value : null;
  if (!Array.isArray(result.items) || !Array.isArray(ended.value.items))
    throw new Error('학생 목록 응답 형식을 확인할 수 없어요.');
  return {
    draftError: saved.status === 'rejected' ? apiMessage(saved.reason) : undefined,
    drafts: draft
      ? [
          {
            id: String(draft.draftId),
            studentName: draft.studentName,
            description: draftDescription(draft.payload.student),
            status: (
              {
                PENDING: 'pending',
                APPROVED: 'approved',
                REJECTED: 'rejected',
                PAYMENT_REQUIRED: 'paymentRequired',
              } as const
            )[draft.status],
          },
        ]
      : [],
    ended: ended.value.items.map((item) => ({
      id: String(item.tutoringId),
      name: item.studentName,
    })),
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
