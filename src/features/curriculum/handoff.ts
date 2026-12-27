import { minuteSchedules } from '@/features/tutoring/createModel';
import type { CurriculumHandoff } from '@/apis/consultCurriculum';
import type { StudentDraft, TextbookDraft, SettlementDraft } from '@/features/tutoring/createModel';
import { gradeCodes, subjectCodes } from './apiModel';
/** 제안 값은 서버에서 받은 그대로 채웁니다. 계좌가 없으면 입력을 기다립니다. */
export function handoffFields(v: CurriculumHandoff): {
  student: StudentDraft;
  textbook: TextbookDraft;
  settlement: SettlementDraft | null;
} {
  const units: Record<string, string> = {
    UNIT: 'Unit',
    SECTION: '단원',
    CHAPTER: 'Chapter',
    PAGE: 'Page',
    ROUND: '회',
    CUSTOM: '기타',
  };
  const primary = v.textbooks[0];
  if (!primary || !units[primary.progressUnit])
    throw new Error('커리큘럼 교재 정보를 확인해 주세요.');
  return {
    student: {
      name: v.student.name,
      grade: Object.keys(gradeCodes).find((k) => gradeCodes[k] === v.student.gradeLevel) ?? null,
      otherGrade: v.student.gradeOther ?? '',
      subjects: v.student.subjects.map(
        (c) => Object.keys(subjectCodes).find((k) => subjectCodes[k] === c) ?? '',
      ),
      otherSubject: v.student.subjectOther ?? '',
    },
    textbook: {
      title: primary.name,
      unit: units[primary.progressUnit],
      otherUnit: primary.customUnitLabel ?? '',
      currentProgress:
        primary.startPosition === null || primary.startPosition === undefined
          ? ''
          : String(primary.startPosition),
      schedules: minuteSchedules(v.schedules),
      extraBooks: v.textbooks.slice(1),
    },
    settlement: {
      count: v.policy.settlementSessionCount,
      timing: v.policy.paymentTiming,
      fee: String(v.policy.tuitionFee),
      bank: { code: v.account?.bankCode ?? null, name: v.account?.bankName ?? '' },
      otherBankName: v.account?.bankCode ? '' : (v.account?.bankName ?? ''),
      accountNumber: v.account?.accountNumber ?? '',
      holder: v.account?.accountHolder ?? '',
    },
  };
}
