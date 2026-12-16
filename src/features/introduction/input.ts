/** 모든 선택 묶음의 마지막 칸입니다. 고르면 직접 입력칸이 열립니다. */
export const OTHER = '기타';
export const statusOptions = ['재학생', '휴학생', '졸업', OTHER] as const;
export const NO_EXPERIENCE = '과외 경험 없음';
export const experienceOptions = [
  NO_EXPERIENCE,
  '멘토링 · 튜터',
  '학원 조교',
  '학원 강사',
  OTHER,
] as const;
export const strengthOptions = [
  '성적 · 등급',
  '개념을 쉽게 설명',
  '진단 후 맞춤 진도',
  '학교 기출 분석',
  '숙제 · 오답 관리',
  '경험담 공유',
  OTHER,
] as const;
export const lessonStyleOptions = [
  '개념 위주',
  '문제풀이 위주',
  '수능 대비',
  '내신 대비',
  OTHER,
] as const;
export const targetOptions = ['초등', '중등', '고등', OTHER] as const;
export const fitOptions = [
  '기초부터 차근차근',
  '중하위권 성적 상승',
  '상위권 굳히기',
  '내신 집중',
  '수능 집중',
  OTHER,
] as const;

export const MAX_STRENGTHS = 2;

export type IntroductionInput = {
  school: string;
  status: (typeof statusOptions)[number] | null;
  experiences: (typeof experienceOptions)[number][];
  strengths: (typeof strengthOptions)[number][];
  lessonStyles: (typeof lessonStyleOptions)[number][];
  targets: (typeof targetOptions)[number][];
  fits: (typeof fitOptions)[number][];
  achievement: string;
  /** 각 묶음에서 '기타'를 골랐을 때 직접 적은 내용 */
  statusOther: string;
  experienceOther: string;
  strengthOther: string;
  lessonStyleOther: string;
  targetOther: string;
  fitOther: string;
};

export const emptyIntroductionInput: IntroductionInput = {
  school: '',
  status: null,
  experiences: [],
  strengths: [],
  lessonStyles: [],
  targets: [],
  fits: [],
  achievement: '',
  statusOther: '',
  experienceOther: '',
  strengthOther: '',
  lessonStyleOther: '',
  targetOther: '',
  fitOther: '',
};

/** 이미 고른 항목이면 빼고, 아니면 더합니다. */
export const toggle = <T>(list: readonly T[], option: T): T[] =>
  list.includes(option) ? list.filter((item) => item !== option) : [...list, option];

/** '과외 경험 없음'은 다른 경험과 함께 고를 수 없습니다. */
export function toggleExperience(
  list: IntroductionInput['experiences'],
  option: IntroductionInput['experiences'][number],
): IntroductionInput['experiences'] {
  if (option === NO_EXPERIENCE) return list.includes(option) ? [] : [option];
  return toggle(
    list.filter((item) => item !== NO_EXPERIENCE),
    option,
  );
}

const filled = (text: string) => text.trim().length > 0;

/** 선택이 하나 이상이고, '기타'를 골랐다면 직접 적은 내용도 있어야 채운 것으로 봅니다. */
const answered = (selected: readonly string[], other: string) =>
  selected.length > 0 && (!selected.includes(OTHER) || filled(other));

/** 별표(*)가 붙은 일곱 항목을 모두 채웠는지 봅니다. */
export const isIntroductionInputComplete = (input: IntroductionInput) =>
  filled(input.school) &&
  answered(input.status ? [input.status] : [], input.statusOther) &&
  answered(input.experiences, input.experienceOther) &&
  answered(input.strengths, input.strengthOther) &&
  answered(input.lessonStyles, input.lessonStyleOther) &&
  answered(input.targets, input.targetOther) &&
  answered(input.fits, input.fitOther);

/** 앞뒤 공백을 지우고, '기타'를 고르지 않은 묶음에 남은 직접 입력 내용은 비웁니다. */
export function normalizeIntroductionInput(input: IntroductionInput): IntroductionInput {
  const other = (selected: readonly string[], text: string) =>
    selected.includes(OTHER) ? text.trim() : '';
  return {
    ...input,
    school: input.school.trim(),
    achievement: input.achievement.trim(),
    statusOther: other(input.status ? [input.status] : [], input.statusOther),
    experienceOther: other(input.experiences, input.experienceOther),
    strengthOther: other(input.strengths, input.strengthOther),
    lessonStyleOther: other(input.lessonStyles, input.lessonStyleOther),
    targetOther: other(input.targets, input.targetOther),
    fitOther: other(input.fits, input.fitOther),
  };
}
