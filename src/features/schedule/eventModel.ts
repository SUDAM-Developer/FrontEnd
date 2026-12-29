import type { ScheduleEventInput } from './AddScheduleSheet';
export const categoryCodes = {
  '학교 시험': 'EXAM',
  교재비: 'TEXTBOOK_FEE',
  생일: 'BIRTHDAY',
  상담: 'CONSULT',
  기타: 'ETC',
} as const;
export type EventCategory = (typeof categoryCodes)[keyof typeof categoryCodes];
export type TeacherEvent = {
  eventId: number;
  category: EventCategory;
  categoryName: string;
  categoryOther?: string | null;
  tutoringId: number | null;
  studentName: string | null;
  date: string;
  memo: string | null;
  shareWithParent: boolean;
};
export function validEventDate(v: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const date = new Date(`${v}T00:00:00Z`);
  return (
    Number.isFinite(date.getTime()) &&
    date.toISOString().slice(0, 10) === v &&
    v >= '1900-01-01' &&
    v <= '2100-12-31'
  );
}
export function eventBody(v: ScheduleEventInput) {
  if (
    !Object.hasOwn(categoryCodes, v.category) ||
    !validEventDate(v.date) ||
    v.memo.trim().length > 40 ||
    (v.category === '기타' && (v.categoryOther?.trim().length ?? 0) > 20) ||
    typeof v.visibleToParent !== 'boolean' ||
    (v.tutoringId !== null && (!Number.isSafeInteger(v.tutoringId) || v.tutoringId <= 0)) ||
    (v.visibleToParent && v.tutoringId === null)
  )
    throw new Error('일정 종류·학생·날짜와 기타 내용 20자·메모 40자 이내를 확인해 주세요.');
  return {
    category: categoryCodes[v.category as keyof typeof categoryCodes],
    categoryOther: v.category === '기타' ? v.categoryOther?.trim() || null : null,
    tutoringId: v.tutoringId,
    date: v.date,
    memo: v.memo.trim() || null,
    shareWithParent: v.visibleToParent,
  };
}
export function parseEvent(v: TeacherEvent): TeacherEvent {
  if (
    !v ||
    !Number.isSafeInteger(v.eventId) ||
    v.eventId <= 0 ||
    !Object.values(categoryCodes).includes(v.category) ||
    !v.categoryName?.trim() ||
    (v.categoryOther != null && typeof v.categoryOther !== 'string') ||
    !validEventDate(v.date) ||
    (v.tutoringId !== null && (!Number.isSafeInteger(v.tutoringId) || v.tutoringId <= 0)) ||
    (v.studentName !== null && typeof v.studentName !== 'string') ||
    (v.memo !== null && typeof v.memo !== 'string') ||
    typeof v.shareWithParent !== 'boolean' ||
    (v.shareWithParent && v.tutoringId === null)
  )
    throw new Error('일정 정보를 확인할 수 없어요. 다시 불러와 주세요.');
  return v;
}
export function eventInput(v: TeacherEvent): ScheduleEventInput {
  parseEvent(v);
  return {
    category: Object.entries(categoryCodes).find(([, code]) => code === v.category)![0],
    tutoringId: v.tutoringId,
    date: v.date,
    memo: v.memo ?? '',
    categoryOther: v.categoryOther ?? '',
    visibleToParent: v.shareWithParent,
  };
}
