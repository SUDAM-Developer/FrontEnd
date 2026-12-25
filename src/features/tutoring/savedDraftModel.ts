import type { TutoringCreateRequest } from './createModel';
export type SavedTutoringDraft = {
  draftId: number;
  studentName: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'PAYMENT_REQUIRED';
  paymentRequestId: number | null;
  savedAt: string;
  payload: TutoringCreateRequest;
};
const id = (v: unknown) => Number.isSafeInteger(v) && (v as number) > 0;
export const subjectNames: Record<string, string> = {
  ENGLISH: '영어',
  MATH: '수학',
  KOREAN: '국어',
  SCIENCE: '과학',
  SOCIAL: '사회',
  OTHER: '기타',
};
export function gradeName(level: number, other?: string) {
  return level === 0
    ? (other ?? '기타')
    : level <= 6
      ? `초${level}`
      : level <= 9
        ? `중${level - 6}`
        : `고${level - 9}`;
}
/** 여러 교재·초대 정보를 폼의 한 권짜리 모델로 축소하지 않습니다. */
export function parseDraftPayload(v: TutoringCreateRequest): TutoringCreateRequest {
  if (
    !v ||
    !v.student?.name?.trim() ||
    !Number.isInteger(v.student.gradeLevel) ||
    v.student.gradeLevel < 0 ||
    v.student.gradeLevel > 12 ||
    !Array.isArray(v.student.subjects) ||
    !v.student.subjects.length ||
    v.student.subjects.some((s) => !Object.hasOwn(subjectNames, s)) ||
    !v.preset ||
    typeof v.preset.skipped !== 'boolean' ||
    !Array.isArray(v.textbooks) ||
    !v.textbooks.length ||
    v.textbooks.length > 5 ||
    v.textbooks.some(
      (t) =>
        !t?.name ||
        !['UNIT', 'SECTION', 'CHAPTER', 'PAGE', 'ROUND', 'CUSTOM'].includes(t.progressUnit) ||
        (t.startPosition != null &&
          (!Number.isSafeInteger(t.startPosition) || t.startPosition < 0)),
    ) ||
    !Array.isArray(v.schedules) ||
    !v.schedules.length ||
    v.schedules.some(
      (s) =>
        !Number.isInteger(s.dayOfWeek) ||
        s.dayOfWeek < 1 ||
        s.dayOfWeek > 7 ||
        !/^([01]\d|2[0-3]):[0-5]\d(:00)?$/.test(s.startTime) ||
        !/^([01]\d|2[0-3]):[0-5]\d(:00)?$/.test(s.endTime),
    ) ||
    !v.policy ||
    !Number.isInteger(v.policy.settlementSessionCount) ||
    v.policy.settlementSessionCount < 1 ||
    v.policy.settlementSessionCount > 20 ||
    !['PREPAID', 'POSTPAID'].includes(v.policy.paymentTiming) ||
    !Number.isSafeInteger(v.policy.tuitionFee) ||
    v.policy.tuitionFee < 10000 ||
    v.policy.tuitionFee > 10000000 ||
    !v.account?.bankName ||
    !v.account.accountHolder ||
    !/^\d{10,14}$/.test(v.account.accountNumber?.replaceAll('-', '')) ||
    !v.settings ||
    !['EVERY_SESSION', 'AT_SETTLEMENT', 'NONE'].includes(v.settings.parentUpdateFrequency) ||
    typeof v.settings.homeworkNotifyEnabled !== 'boolean' ||
    !Array.isArray(v.invite?.parents) ||
    v.invite.parents.length < 1 ||
    v.invite.parents.length > 2 ||
    v.invite.parents.some((p) => !/^010-?\d{4}-?\d{4}$/.test(p.phone)) ||
    (v.invite.studentPhone != null && !/^010-?\d{4}-?\d{4}$/.test(v.invite.studentPhone))
  )
    throw new Error('저장한 과외 입력을 확인할 수 없어요. 다시 불러와 주세요.');
  return {
    ...v,
    schedules: v.schedules.map((s) => ({
      ...s,
      startTime: s.startTime.slice(0, 5),
      endTime: s.endTime.slice(0, 5),
    })),
  };
}
export function parseSavedDraft(v: SavedTutoringDraft | null) {
  if (v === null) return null;
  if (
    !v ||
    !id(v.draftId) ||
    !v.studentName ||
    !['PENDING', 'APPROVED', 'REJECTED', 'PAYMENT_REQUIRED'].includes(v.status) ||
    (v.paymentRequestId !== null && !id(v.paymentRequestId)) ||
    !v.savedAt ||
    !Number.isFinite(new Date(v.savedAt).getTime())
  )
    throw new Error('저장한 과외를 확인할 수 없어요.');
  const payload = parseDraftPayload(v.payload);
  if (v.studentName !== v.payload.student.name)
    throw new Error('저장한 과외의 학생 정보가 일치하지 않아요.');
  return { ...v, payload };
}
export function comparablePayload(v: TutoringCreateRequest) {
  const clean = (item: unknown): unknown =>
    Array.isArray(item)
      ? item.map(clean)
      : item && typeof item === 'object'
        ? Object.fromEntries(
            Object.entries(item)
              .filter(([k, x]) => x != null && !['draftId'].includes(k))
              .sort(([a], [b]) => a.localeCompare(b))
              .map(([k, x]) => [k, clean(x)]),
          )
        : item;
  return JSON.stringify(
    clean({
      ...v,
      schedules: v.schedules.map((s) => ({
        ...s,
        startTime: s.startTime.replace(/^(\d{2}:\d{2}):00$/, '$1'),
        endTime: s.endTime.replace(/^(\d{2}:\d{2}):00$/, '$1'),
      })),
    }),
  );
}
