import type { StudentDetail } from '@/features/student-detail/model';

/** 학부모가 다른 날짜를 요청한 그 보강일 때만 홈에서 바로 다시 고릅니다. */
export function canReselectMakeup(detail: Pick<StudentDetail, 'upcoming'>, requestId: number) {
  const makeup = detail.upcoming?.makeup;
  return makeup?.makeupRequestId === requestId && makeup.status === 'OTHER_DATE_REQUESTED';
}
