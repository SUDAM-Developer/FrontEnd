import type { HomeTodos } from '@/apis/home';
export type HomeLesson = {
  id: string;
  studentName: string;
  description: string;
  schedule: string;
  sessionNumber: number | null;
  source?: import('@/apis/schedules').ScheduleLesson;
  recordable?: boolean;
  statusLabel?: string;
  progressNote?: string;
  timeLabel?: string;
  completedCount: number;
  totalCount: number;
};
export type HomeTask = {
  id: 'records' | 'messages' | 'reports' | 'income' | 'makeup';
  label: string;
  /** null은 조회 API가 없거나 조회에 실패한 상태이며 0건이 아닙니다. */
  count: number | null;
  /** 보강 답변 줄에서 열 학생 상세의 과외 ID */
  tutoringId?: number;
  /** 다시 고를 보강 요청 ID */
  makeupRequestId?: number;
  /** '안 보낸 카톡' 줄에서 다시 열 가장 오래된 공유 */
  unsent?: NonNullable<HomeTodos['oldestUnsentShare']>;
};
export type HomeData = {
  teacherLabel: string;
  dateLabel: string;
  lessons: HomeLesson[];
  tasks: HomeTask[];
  /** false는 조회 미연결 상태이며, 실제 수업이 0건이라는 의미가 아닙니다. */
  scheduleAvailable?: boolean;
};
