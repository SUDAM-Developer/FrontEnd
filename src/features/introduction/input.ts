export const statusOptions = ['재학생', '휴학생', '졸업', '기타'] as const;
export const NO_EXPERIENCE = '과외 경험 없음';
export const experienceOptions = [
  NO_EXPERIENCE,
  '멘토링 · 튜터',
  '학원 조교',
  '학원 강사',
  '기타',
] as const;
export const strengthOptions = [
  '성적 · 등급',
  '개념을 쉽게 설명',
  '진단 후 맞춤 진도',
  '학교 기출 분석',
  '숙제 · 오답 관리',
  '경험담 공유',
  '기타',
] as const;
export const lessonStyleOptions = [
  '개념 위주',
  '문제풀이 위주',
  '수능 대비',
  '내신 대비',
  '기타',
] as const;
export const targetOptions = ['초등', '중등', '고등', '기타'] as const;
export const fitOptions = [
  '기초부터 차근차근',
  '중하위권 성적 상승',
  '상위권 굳히기',
  '내신 집중',
  '수능 집중',
  '기타',
] as const;

export const MAX_STRENGTHS = 2;
export const MAX_ACHIEVEMENT_LENGTH = 80;
/** '기타' 직접 입력 글자 수 */
export const MAX_OTHER_LENGTH = 20;

export type OtherKey = 'status' | 'experience' | 'strength' | 'style' | 'target' | 'fit';

export type IntroductionInput = {
  school: string;
  status: (typeof statusOptions)[number] | null;
  experiences: (typeof experienceOptions)[number][];
  strengths: (typeof strengthOptions)[number][];
  lessonStyles: (typeof lessonStyleOptions)[number][];
  targets: (typeof targetOptions)[number][];
  fits: (typeof fitOptions)[number][];
  achievement: string;
  other?: Partial<Record<OtherKey, string>>;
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
};

/** 이미 고른 항목이면 빼고, 아니면 더합니다. */
export const toggle = <T>(list: readonly T[], option: T): T[] =>
  list.includes(option) ? list.filter((item) => item !== option) : [...list, option];

/** 강점은 고른 순서대로 담고, 한도를 채웠으면 먼저 고른 것을 그대로 둡니다. */
export function toggleStrength(
  list: IntroductionInput['strengths'],
  option: IntroductionInput['strengths'][number],
): IntroductionInput['strengths'] {
  if (!list.includes(option) && list.length >= MAX_STRENGTHS) return list;
  return toggle(list, option);
}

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

/** 별표(*)가 붙은 다섯 항목을 모두 채웠는지 봅니다. */
export const isIntroductionInputComplete = (input: IntroductionInput) =>
  input.school.trim().length > 0 &&
  input.status !== null &&
  input.experiences.length > 0 &&
  input.strengths.length > 0 &&
  input.lessonStyles.length > 0;

/** 잘 맞는 학생은 선택 순서를 유지하며 최대 세 개까지 고릅니다. */
export function toggleFit(
  list: IntroductionInput['fits'],
  option: IntroductionInput['fits'][number],
) {
  if (!list.includes(option) && list.length >= 3) return list;
  return toggle(list, option);
}
