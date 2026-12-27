import { getHomeTodos } from '@/apis/home';
import { getDailySchedule } from '@/apis/schedules';
import type { ScheduleLesson } from '@/apis/schedules';
import { todayInSeoul } from '@/features/schedule/dates';
import { apiMessage } from '@/hooks/useApiResource';
import type { HomeTask, HomeLesson } from './types';
import { parseHomeDaily, homeLesson } from './homeModel';
export type HomeSummary = {
  date: string;
  lessons: HomeLesson[] | null;
  scheduleError?: string;
  /** 지금 이후 가장 가까운 수업 */
  nextLesson: ScheduleLesson | null;
  tasks: HomeTask[];
  taskErrors: string[];
};
export async function loadHomeSummary(signal: AbortSignal): Promise<HomeSummary> {
  const date = todayInSeoul();
  const [daily, todos] = await Promise.allSettled([
    getDailySchedule(date, signal)
      .then((v) => parseHomeDaily(v, date))
      .then((v) => ({ raw: v, lessons: v.sessions.map(homeLesson) })),
    getHomeTodos(signal),
  ]);
  const todo = todos.status === 'fulfilled' ? todos.value : null;
  const data = daily.status === 'fulfilled' ? daily.value : null;
  return {
    date,
    lessons: data?.lessons ?? null,
    nextLesson: data?.raw.upcoming?.[0] ?? null,
    scheduleError: daily.status === 'rejected' ? apiMessage(daily.reason) : undefined,
    tasks: [
      { id: 'records', label: '미기록 수업', count: todo?.unrecordedSessionCount ?? null },
      {
        id: 'messages',
        label: '안 보낸 카톡',
        count: todo?.unsentShareCount ?? null,
        unsent: todo?.oldestUnsentShare ?? undefined,
      },
      { id: 'reports', label: '발송 대기 정산 리포트', count: todo?.reportToSendCount ?? null },
      { id: 'income', label: '미입금', count: todo?.unpaidInvoiceCount ?? null },
      {
        id: 'makeup',
        label: '보강 답변 확인',
        count: todo?.makeupReplyCount ?? null,
        tutoringId: todo?.oldestMakeupReply?.tutoringId,
        makeupRequestId: todo?.oldestMakeupReply?.makeupRequestId,
      },
    ],
    taskErrors: todos.status === 'rejected' ? ['할 일'] : [],
  };
}
/** 일부 항목을 확인하지 못했다면 합계를 확정하지 않습니다. */
export const knownTaskTotal = (tasks: HomeTask[]) =>
  tasks.some((task) => task.count === null)
    ? null
    : tasks.reduce((sum, task) => sum + task.count!, 0);
