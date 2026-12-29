export const gradeOptions = ['초6', '중1', '중2', '중3', '고1', '고2', '고3', '기타'] as const;
export const subjectOptions = ['수학', '영어', '국어', '과학', '사회', '기타'] as const;
export const levelOptions = ['상위권', '중상위권', '중위권', '하위권', '기타'] as const;
export const goalOptions = ['내신 대비', '수능 대비', '선행', '기초 다지기', '기타'] as const;
export const periodOptions = ['1개월', '3개월', '6개월', '1년', '기타'] as const;
export const weeklyOptions = ['주 1회', '주 2회', '주 3회', '기타'] as const;

/** 하단 버튼 위 안내 문구를 정하는 이용권 상태 */
export type VoucherStatus = 'used' | 'available' | 'pending' | 'required';

export type StudentInfo = {
  other?: Partial<Record<'grade' | 'subject' | 'level' | 'goal' | 'period' | 'weekly', string>>;
  studentName: string;
  grade: (typeof gradeOptions)[number] | null;
  subject: (typeof subjectOptions)[number] | null;
  level: (typeof levelOptions)[number] | null;
  goals?: (typeof goalOptions)[number][];
  /** 이전 임시 저장본 호환 */
  goal?: (typeof goalOptions)[number] | null;
  name: string;
  exam: string;
  period: (typeof periodOptions)[number] | null;
  weekly: (typeof weeklyOptions)[number] | null;
  memo: string;
};

export const emptyStudentInfo: StudentInfo = {
  studentName: '',
  grade: null,
  subject: null,
  level: null,
  goals: [],
  name: '',
  exam: '',
  period: null,
  weekly: null,
  memo: '',
};

/** 별표(*)가 붙은 일곱 항목을 모두 채웠는지 봅니다. */
export const isStudentInfoComplete = (info: StudentInfo) =>
  info.studentName.trim().length > 0 &&
  info.grade !== null &&
  info.subject !== null &&
  info.level !== null &&
  studentGoals(info).length > 0 &&
  info.period !== null &&
  info.weekly !== null;

/** 이미 만든 학생이거나 쓸 이용권이 있으면, 다른 입금이 확인 중이어도 막지 않습니다. */
export function voucherStatusFor(
  hasCurriculum: boolean,
  passes: { availableCount: number; hasPendingRequest: boolean },
): VoucherStatus {
  if (hasCurriculum) return 'used';
  if (passes.availableCount > 0) return 'available';
  return passes.hasPendingRequest ? 'pending' : 'required';
}

/** 쓸 이용권이 있으면 안내할 것이 없어 null 입니다. */
export function voucherHelpText(status: VoucherStatus, studentName: string): string | null {
  switch (status) {
    case 'used':
      return studentName.trim()
        ? `${studentName.trim()} 학생 커리큘럼 이용권을 썼어요`
        : '커리큘럼 이용권을 썼어요';
    case 'available':
      return null;
    case 'pending':
      return '입금 확인 중이에요 · 확인되면 커리큘럼을 받을 수 있어요';
    case 'required':
      return '커리큘럼은 커리큘럼 이용권으로 받아요';
  }
}

/** 복수 선택 값이 있으면 빈 배열도 우선하며 이전 단일 저장본만 호환합니다. */
export function studentGoals(info: StudentInfo): (typeof goalOptions)[number][] {
  return info.goals ?? (info.goal ? [info.goal] : []);
}
