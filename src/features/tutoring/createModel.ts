import type { OperationPreferences } from './operation';
export type StudentDraft = {
  name: string;
  grade: string | null;
  otherGrade: string;
  subjects: string[];
  otherSubject: string;
};
export type ScheduleDraft = { dayOfWeek: number; startTime: string; endTime: string };
export type TextbookDraft = {
  title: string;
  unit: string | null;
  otherUnit: string;
  currentProgress: string;
  schedules: ScheduleDraft[];
  /** 첫 교재 다음에 추가한 교재. 서버 요청 형식 그대로 담습니다. */
  extraBooks?: ExtraBook[];
};
export type ExtraBook = {
  name: string;
  progressUnit: string;
  customUnitLabel?: string;
  startPosition?: number;
};
export const MAX_TEXTBOOKS = 5;
export type SettlementDraft = {
  count: number;
  timing: 'PREPAID' | 'POSTPAID';
  fee: string;
  bank: { code: string | null; name: string };
  otherBankName: string;
  accountNumber: string;
  holder: string;
};
export type ParentDraft = { phone: string; title: '어머님' | '아버님' | '보호자님' | null };
export type CreationDraft = {
  curriculumHandoff?: import('@/apis/consultCurriculum').CurriculumHandoff | null;
  operation: OperationPreferences | null;
  student: StudentDraft | null;
  textbook: TextbookDraft | null;
  settlement: SettlementDraft | null;
};
const subjects: Record<string, string> = {
  국어: 'KOREAN',
  영어: 'ENGLISH',
  수학: 'MATH',
  과학: 'SCIENCE',
  사회: 'SOCIAL',
  기타: 'OTHER',
};
const grades: Record<string, number> = {
  초6: 6,
  중1: 7,
  중2: 8,
  중3: 9,
  고1: 10,
  고2: 11,
  고3: 12,
  기타: 0,
};
const units: Record<string, string> = {
  Unit: 'UNIT',
  단원: 'SECTION',
  Chapter: 'CHAPTER',
  Page: 'PAGE',
  회: 'ROUND',
  기타: 'CUSTOM',
};
const frequency = {
  EVERY_LESSON: 'EVERY_SESSION',
  SETTLEMENT_ONLY: 'AT_SETTLEMENT',
  NONE: 'NONE',
} as const;
const CLOCK = /^([01]\d|2[0-3]):[0-5]\d$/;
/**
 * 시각 입력에 콜론을 넣습니다. 끝에 이어 칠 때만 바꾸고, 지우거나 중간을 고칠 때는 그대로 둡니다.
 * 앞 두 자리가 시가 될 수 없으면(예: 930) 한 자리 시로 보고 09:30으로 만듭니다.
 */
export function formatClock(previous: string, next: string) {
  if (next.length <= previous.length || !next.startsWith(previous)) return next;
  let digits = next.replace(/\D/g, '');
  if (/^\d:$/.test(next) || Number(digits.slice(0, 2)) > 23) digits = `0${digits}`;
  digits = digits.slice(0, 4);
  return digits.length < 2 ? digits : `${digits.slice(0, 2)}:${digits.slice(2)}`;
}
/** 서버는 10분 단위가 아닌 수업 시간을 거절합니다. 다 입력한 시각만 검사합니다. */
export const offTimeUnit = (time: string) => CLOCK.test(time) && !time.endsWith('0');
/** 예전 저장값의 0초만 제거하며, 실제 초 단위 값은 그대로 두어 검증에서 거절합니다. */
export const minuteTime = (value: string) => value.replace(/^(\d{2}:\d{2}):00$/, '$1');
export const minuteSchedules = (schedules: ScheduleDraft[]) =>
  schedules.map((s) => ({
    ...s,
    startTime: minuteTime(s.startTime),
    endTime: minuteTime(s.endTime),
  }));
/** 두 시각을 다 입력했는데 종료가 시작과 같거나 이른 경우입니다. */
export const endsTooEarly = (s: ScheduleDraft) =>
  CLOCK.test(s.startTime) && CLOCK.test(s.endTime) && s.endTime <= s.startTime;
export const validSchedule = (s: ScheduleDraft) =>
  Number.isInteger(s.dayOfWeek) &&
  s.dayOfWeek >= 1 &&
  s.dayOfWeek <= 7 &&
  CLOCK.test(s.startTime) &&
  CLOCK.test(s.endTime) &&
  !offTimeUnit(s.startTime) &&
  !offTimeUnit(s.endTime) &&
  s.startTime < s.endTime;
export function buildTutoringRequest(
  draft: CreationDraft,
  parents: ParentDraft[],
  studentPhone: string,
) {
  const { operation, student: s, textbook: t, settlement: a } = draft;
  if (!s || !t || !a) throw new Error('앞 단계의 학생·교재·정산 정보를 먼저 입력해 주세요.');
  if (
    !s.name.trim() ||
    s.name.trim().length > 10 ||
    s.grade === null ||
    !(s.grade in grades) ||
    !s.subjects.length ||
    s.subjects.some((v) => !subjects[v]) ||
    (s.grade === '기타' && (!s.otherGrade.trim() || s.otherGrade.trim().length > 10)) ||
    (s.subjects.includes('기타') && (!s.otherSubject.trim() || s.otherSubject.trim().length > 10))
  )
    throw new Error('학생 정보를 확인해 주세요.');
  if (
    !t.title.trim() ||
    t.title.trim().length > 20 ||
    !t.unit ||
    !units[t.unit] ||
    (t.unit === '기타' && (!t.otherUnit.trim() || t.otherUnit.trim().length > 5)) ||
    !/^\d+$/.test(t.currentProgress) ||
    !Number.isSafeInteger(Number(t.currentProgress))
  )
    throw new Error('교재와 숫자 진도를 확인해 주세요.');
  const extraBooks = t.extraBooks ?? draft.curriculumHandoff?.textbooks.slice(1) ?? [];
  if (
    extraBooks.length >= MAX_TEXTBOOKS ||
    extraBooks.some((book) => !book.name.trim() || book.name.trim().length > 20)
  )
    throw new Error('추가한 교재를 확인해 주세요.');
  const schedules = minuteSchedules(t.schedules);
  if (
    !schedules.length ||
    !schedules.every(validSchedule) ||
    new Set(schedules.map((v) => v.dayOfWeek)).size !== schedules.length
  )
    throw new Error('수업 요일과 시작·종료 시간을 확인해 주세요.');
  if (
    !Number.isInteger(a.count) ||
    a.count < 1 ||
    a.count > 20 ||
    !/^\d+$/.test(a.fee) ||
    Number(a.fee) < 10000 ||
    Number(a.fee) > 10000000 ||
    !['PREPAID', 'POSTPAID'].includes(a.timing) ||
    !/^\d{10,14}$/.test(a.accountNumber.replaceAll('-', '')) ||
    !a.holder.trim() ||
    a.holder.trim().length > 20 ||
    !(a.bank.code ? /^\d{3}$/.test(a.bank.code) && a.bank.name.trim() : a.otherBankName.trim()) ||
    (a.bank.code ? a.bank.name : a.otherBankName).trim().length > 20
  )
    throw new Error('정산 조건과 계좌를 확인해 주세요.');
  const phone = (v: string) => /^010-?\d{4}-?\d{4}$/.test(v);
  const selectedParents = parents.filter((p, i) => i === 0 || p.phone.length > 0);
  if (
    !selectedParents.length ||
    selectedParents.length > 2 ||
    !selectedParents.every((p) => phone(p.phone)) ||
    (studentPhone && !phone(studentPhone))
  )
    throw new Error('휴대폰 번호를 확인해 주세요.');
  const f = operation ? frequency[operation.reportFrequency] : 'NONE';
  return {
    ...(draft.curriculumHandoff
      ? {
          curriculumId: draft.curriculumHandoff.curriculumId,
        }
      : {}),
    preset: operation ? { skipped: false, parentUpdateAnswer: f } : { skipped: true },
    student: {
      name: s.name.trim(),
      gradeLevel: grades[s.grade],
      ...(s.grade === '기타' ? { gradeOther: s.otherGrade.trim() } : {}),
      subjects: s.subjects.map((v) => subjects[v]),
      ...(s.subjects.includes('기타') ? { subjectOther: s.otherSubject.trim() } : {}),
    },
    textbooks: [
      {
        name: t.title.trim(),
        progressUnit: units[t.unit],
        ...(t.unit === '기타' ? { customUnitLabel: t.otherUnit.trim() } : {}),
        startPosition: Number(t.currentProgress),
      },
      ...extraBooks.map((book) => ({ ...book, name: book.name.trim() })),
    ],
    schedules,
    policy: { settlementSessionCount: a.count, paymentTiming: a.timing, tuitionFee: Number(a.fee) },
    account: {
      ...(a.bank.code ? { bankCode: a.bank.code } : {}),
      bankName: (a.bank.code ? a.bank.name : a.otherBankName).trim(),
      accountNumber: a.accountNumber.replaceAll('-', ''),
      accountHolder: a.holder.trim(),
    },
    settings: {
      parentUpdateFrequency: f,
      homeworkNotifyEnabled: operation?.homeworkReminder ?? false,
    },
    invite: {
      parents: selectedParents.map((p) => ({
        phone: p.phone.replaceAll('-', ''),
        ...(p.title
          ? {
              label: ({ 어머님: 'MOTHER', 아버님: 'FATHER', 보호자님: 'GUARDIAN' } as const)[
                p.title
              ],
            }
          : {}),
      })),
      ...(studentPhone ? { studentPhone: studentPhone.replaceAll('-', '') } : {}),
    },
  };
}
export type TutoringCreateRequest = ReturnType<typeof buildTutoringRequest> & {
  draftId?: number;
  consultStudentId?: number;
  curriculumId?: number;
};
