import { getInvoices } from '@/apis/billing';
import { getReportDeliveries } from '@/apis/reports';
import { getUnconfirmedShareCount } from '@/apis/shares';
import { getDailySchedule } from '@/apis/schedules';
import type { DailySchedule, ScheduleLesson } from '@/apis/schedules';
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
  const [daily, reports, invoices, shares] = await Promise.allSettled([
    getDailySchedule(date, signal)
      .then((v) => parseHomeDaily(v, date))
      .then((v) => ({ raw: v, lessons: v.sessions.map(homeLesson) })),
    getReportDeliveries(signal),
    getInvoices(signal),
    getUnconfirmedShareCount(signal),
  ]);
  const count = (v: unknown) =>
    Number.isSafeInteger(v) && (v as number) >= 0 ? (v as number) : null;
  const pendingReports =
    reports.status === 'fulfilled' &&
    Array.isArray(reports.value.items) &&
    reports.value.items.every(
      (v) => v && ['GENERATED', 'FAILED', 'SENT', 'SCHEDULED'].includes(v.status),
    )
      ? reports.value.items.filter((v) => ['GENERATED', 'FAILED'].includes(v.status)).length
      : null;
  const unpaid = invoices.status === 'fulfilled' ? count(invoices.value?.unpaidCount) : null;
  const unconfirmed = shares.status === 'fulfilled' ? count(shares.value) : null;
  const data = daily.status === 'fulfilled' ? daily.value : null;
  return {
    date,
    lessons: data?.lessons ?? null,
    nextLesson: data?.raw.upcoming?.[0] ?? null,
    scheduleError: daily.status === 'rejected' ? apiMessage(daily.reason) : undefined,
    tasks: [
      {
        id: 'records',
        label: '오늘 미기록 수업',
        count: data
          ? data.raw.sessions.filter(
              (v: DailySchedule['sessions'][number]) => !v.hasRecord && v.status === 'SCHEDULED',
            ).length
          : null,
      },
      { id: 'messages', label: '발송 확인 전 카톡', count: unconfirmed },
      { id: 'reports', label: '발송 대기 정산 리포트', count: pendingReports },
      { id: 'income', label: '미입금', count: unpaid },
    ],
    taskErrors: [
      pendingReports === null ? '리포트' : null,
      unpaid === null ? '입금' : null,
      unconfirmed === null ? '카톡 발송 기록' : null,
    ].filter((v): v is string => v !== null),
  };
}
/** 일부 항목을 확인하지 못했다면 합계를 확정하지 않습니다. */
export const knownTaskTotal = (tasks: HomeTask[]) =>
  tasks.some((task) => task.count === null)
    ? null
    : tasks.reduce((sum, task) => sum + task.count!, 0);
