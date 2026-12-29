import type { IntroductionInput } from './input';
import type { IntroductionDiagnosis, DiagnosisSectionId } from './types';
export const introKeys = [
  'HEADLINE',
  'ABOUT',
  'STYLE',
  'FIT',
  'CURRICULUM',
  'CARE',
  'PROOF',
  'GUIDE',
] as const;
export type IntroKey = (typeof introKeys)[number];
export type Choice = { code: string; other?: string | null };
export type IntroInputs = {
  schoolMajor: string;
  currentStatus: Choice;
  targetLevels: Choice[];
  fitStudents: Choice[];
  targetLevel?: Choice;
  fitStudent?: Choice;
  experience: Choice;
  strengths: Choice[];
  style: Choice;
  achievementLine?: string | null;
};
export type IntroDraftInputs = {
  schoolMajor: string;
  currentStatus: Choice | null;
  targetLevels: Choice[];
  fitStudents: Choice[];
  targetLevel?: Choice | null;
  fitStudent?: Choice | null;
  experience: Choice | null;
  strengths: Choice[];
  style: Choice | null;
  achievementLine: string | null;
};
export type IntroResponse = {
  status: 'NONE' | 'DIAGNOSED' | 'PENDING' | 'UNLOCKED';
  referenceCount: number | null;
  typicalLength: { min: number; max: number } | null;
  subjects: string[];
  subjectOther: string | null;
  inputs: IntroInputs | null;
  draft?: Partial<IntroDraftInputs> | null;
  aiStatus: 'PENDING' | 'DONE' | 'FAILED' | null;
  lengthMode: 'SHORT' | 'NORMAL' | null;
  copiedAt: string | null;
  totalLength: number;
  sections: {
    sectionKey: IntroKey;
    sortOrder: number;
    title: string;
    core: boolean;
    usagePercent: number | null;
    fillStatus: 'FILLED' | 'SUDAM_FILLS' | 'BETTER_IF_WRITTEN';
    isAiDraft: boolean;
    isLocked: boolean;
    body: string | null;
    length: number;
  }[];
};
export const choices = {
  status: { 재학생: 'ENROLLED', 휴학생: 'ON_LEAVE', 졸업: 'GRADUATED', 기타: 'OTHER' },
  experience: {
    '과외 경험 없음': 'NONE',
    '멘토링 · 튜터': 'MENTORING',
    '학원 조교': 'ACADEMY_ASSISTANT',
    '학원 강사': 'ACADEMY_TEACHER',
    기타: 'OTHER',
  },
  strength: {
    '성적 · 등급': 'GRADES',
    '개념을 쉽게 설명': 'EASY_EXPLAIN',
    '진단 후 맞춤 진도': 'DIAGNOSIS',
    '학교 기출 분석': 'EXAM_ANALYSIS',
    '숙제 · 오답 관리': 'HOMEWORK_CARE',
    '경험담 공유': 'OWN_STRUGGLE',
    기타: 'OTHER',
  },
  style: {
    '개념 위주': 'CONCEPT',
    '문제풀이 위주': 'PROBLEM',
    '수능 대비': 'SUNEUNG',
    '내신 대비': 'SCHOOL_EXAM',
    기타: 'OTHER',
  },
  target: { 초등: 'ELEMENTARY', 중등: 'MIDDLE', 고등: 'HIGH', 기타: 'OTHER' },
  fit: {
    '기초부터 차근차근': 'BASICS',
    '중하위권 성적 상승': 'LOWER_TO_MIDDLE',
    '상위권 굳히기': 'TOP_KEEP',
    '내신 집중': 'SCHOOL_EXAM',
    '수능 집중': 'SUNEUNG',
    기타: 'OTHER',
  },
} as const;
export function introInputError(v: IntroductionInput) {
  if (!v.school.trim() || v.school.trim().length > 24)
    return '학교 · 전공을 1~24자로 입력해 주세요.';
  if (
    !v.status ||
    v.experiences.length !== 1 ||
    v.lessonStyles.length !== 1 ||
    v.targets.length < 1 ||
    v.fits.length < 1 ||
    v.fits.length > 3 ||
    new Set(v.targets).size !== v.targets.length ||
    new Set(v.fits).size !== v.fits.length ||
    v.strengths.length < 1 ||
    v.strengths.length > 2 ||
    new Set(v.strengths).size !== v.strengths.length
  )
    return '필수 항목을 골라 주세요. 잘 맞는 학생은 1~3개, 강점은 1~2개, 경험과 수업 스타일은 한 개씩 선택합니다.';
  if (v.achievement.trim().length > 80) return '성과 · 내 경험 한 줄은 80자까지 입력해 주세요.';
  const selected = {
    status: [v.status],
    experience: v.experiences,
    strength: v.strengths,
    style: v.lessonStyles,
    target: v.targets,
    fit: v.fits,
  };
  for (const key of Object.keys(selected) as (keyof typeof choices)[]) {
    for (const label of selected[key]) {
      if (!(label in choices[key])) return '선택 항목을 확인해 주세요.';
    }
    if (
      selected[key].includes('기타') &&
      (!v.other?.[key]?.trim() || v.other[key]!.trim().length > 20)
    )
      return '기타 내용을 1~20자로 입력해 주세요.';
  }
  return '';
}
export function introInputBody(v: IntroductionInput): IntroInputs {
  const error = introInputError(v);
  if (error) throw new Error(error);
  function choice(key: keyof typeof choices, label: string): Choice {
    const code = (choices[key] as Record<string, string>)[label];
    return { code, ...(code === 'OTHER' ? { other: v.other![key]!.trim() } : {}) };
  }
  return {
    schoolMajor: v.school.trim(),
    currentStatus: choice('status', v.status!),
    experience: choice('experience', v.experiences[0]),
    strengths: v.strengths.map((s) => choice('strength', s)),
    style: choice('style', v.lessonStyles[0]),
    targetLevels: v.targets.map((t) => choice('target', t)),
    fitStudents: v.fits.map((f) => choice('fit', f)),
    achievementLine: v.achievement.trim() || null,
  };
}
/** 모든 칸을 보내야 지운 선택도 서버 임시 저장에서 제거됩니다. */
export function introDraftBody(v: IntroductionInput): IntroDraftInputs {
  function choice(key: keyof typeof choices, label?: string | null): Choice | null {
    if (!label) return null;
    const code = (choices[key] as Record<string, string>)[label];
    if (!code) throw new Error('선택 항목을 확인해 주세요.');
    const other = v.other?.[key] ?? '';
    if (code === 'OTHER' && other.length > 20)
      throw new Error('기타 내용은 20자까지 입력해 주세요.');
    return { code, ...(code === 'OTHER' ? { other } : {}) };
  }
  if (
    v.school.length > 24 ||
    v.achievement.length > 80 ||
    v.strengths.length > 2 ||
    v.fits.length > 3 ||
    new Set(v.targets).size !== v.targets.length ||
    new Set(v.fits).size !== v.fits.length ||
    v.experiences.length > 1 ||
    v.lessonStyles.length > 1
  )
    throw new Error('입력 글자 수와 선택 개수를 확인해 주세요.');
  return {
    schoolMajor: v.school,
    currentStatus: choice('status', v.status),
    experience: choice('experience', v.experiences[0]),
    strengths: v.strengths.map((s) => choice('strength', s)!),
    style: choice('style', v.lessonStyles[0]),
    targetLevels: v.targets.map((t) => choice('target', t)!),
    fitStudents: v.fits.map((f) => choice('fit', f)!),
    achievementLine: v.achievement || null,
  };
}

export function restoreIntroInput(
  v: Partial<IntroDraftInputs> | null,
): IntroductionInput | undefined {
  if (!v) return undefined;
  const other: NonNullable<IntroductionInput['other']> = {};
  function label(key: keyof typeof choices, c: Choice | null | undefined) {
    if (c == null) return null;
    const found = Object.entries(choices[key]).find(([, code]) => code === c.code)?.[0];
    if (!found) throw new Error('저장된 소개서 선택값을 확인할 수 없어요.');
    if (c.code === 'OTHER') other[key] = c.other ?? '';
    return found;
  }
  return {
    school: v.schoolMajor ?? '',
    status: label('status', v.currentStatus) as IntroductionInput['status'],
    experiences: (v.experience
      ? [label('experience', v.experience)]
      : []) as IntroductionInput['experiences'],
    strengths: (v.strengths ?? []).map((s) =>
      label('strength', s),
    ) as IntroductionInput['strengths'],
    lessonStyles: (v.style ? [label('style', v.style)] : []) as IntroductionInput['lessonStyles'],
    targets: (v.targetLevels ?? (v.targetLevel ? [v.targetLevel] : [])).map((c) =>
      label('target', c),
    ) as IntroductionInput['targets'],
    fits: (v.fitStudents ?? (v.fitStudent ? [v.fitStudent] : [])).map((c) =>
      label('fit', c),
    ) as IntroductionInput['fits'],
    achievement: v.achievementLine ?? '',
    other,
  };
}
export function parseIntro(v: IntroResponse): IntroResponse {
  if (
    !v ||
    !['NONE', 'DIAGNOSED', 'PENDING', 'UNLOCKED'].includes(v.status) ||
    !Array.isArray(v.subjects) ||
    !Array.isArray(v.sections) ||
    !Number.isSafeInteger(v.totalLength) ||
    v.totalLength < 0 ||
    (v.referenceCount !== null &&
      (!Number.isSafeInteger(v.referenceCount) || v.referenceCount < 0)) ||
    (v.typicalLength !== null &&
      (!Number.isSafeInteger(v.typicalLength.min) ||
        !Number.isSafeInteger(v.typicalLength.max) ||
        v.typicalLength.min < 0 ||
        v.typicalLength.max < v.typicalLength.min)) ||
    ![null, 'PENDING', 'DONE', 'FAILED'].includes(v.aiStatus) ||
    ![null, 'SHORT', 'NORMAL'].includes(v.lengthMode) ||
    new Set(v.sections.map((s) => s?.sectionKey)).size !== v.sections.length ||
    v.sections.some(
      (s) =>
        !s ||
        !introKeys.includes(s.sectionKey) ||
        !Number.isInteger(s.sortOrder) ||
        typeof s.title !== 'string' ||
        typeof s.core !== 'boolean' ||
        typeof s.isLocked !== 'boolean' ||
        typeof s.isAiDraft !== 'boolean' ||
        !['FILLED', 'SUDAM_FILLS', 'BETTER_IF_WRITTEN'].includes(s.fillStatus) ||
        !Number.isSafeInteger(s.length) ||
        s.length < 0 ||
        (s.usagePercent !== null &&
          (!Number.isInteger(s.usagePercent) || s.usagePercent < 0 || s.usagePercent > 100)) ||
        (!s.isLocked && typeof s.body !== 'string'),
    )
  )
    throw new Error('소개서 정보를 확인할 수 없어요. 다시 불러와 주세요.');
  restoreIntroInput(v.inputs);
  restoreIntroInput(v.draft ?? null);
  return {
    ...v,
    sections: v.sections
      .map((s) => ({ ...s, body: s.isLocked ? null : s.body }))
      .sort((a, b) => a.sortOrder - b.sortOrder),
  };
}
const subjects: Record<string, string> = {
  ENGLISH: '영어',
  MATH: '수학',
  KOREAN: '국어',
  SCIENCE: '과학',
  SOCIAL: '사회',
  OTHER: '기타',
};
export function introSummary(v: IntroResponse) {
  return [
    v.inputs?.schoolMajor,
    ...v.subjects.map((s) => (s === 'OTHER' ? v.subjectOther || '기타' : (subjects[s] ?? s))),
  ]
    .filter(Boolean)
    .join(' · ');
}
const diagnosisIds: Record<IntroKey, DiagnosisSectionId> = {
  HEADLINE: 'headline',
  ABOUT: 'teacher',
  STYLE: 'lesson',
  FIT: 'student',
  CURRICULUM: 'curriculum',
  CARE: 'management',
  PROOF: 'experience',
  GUIDE: 'consultation',
};
export function diagnosisView(v: IntroResponse, price: number): IntroductionDiagnosis {
  return {
    profileLabel: introSummary(v),
    comparisonLabel:
      v.referenceCount === null
        ? '소개서 구성을 확인해요'
        : `인기 선생님 소개서 ${v.referenceCount.toLocaleString('ko-KR')}건과 비교해 봤어요`,
    inputCount: v.sections.filter((s) => s.fillStatus === 'FILLED').length,
    estimatedCharacters: v.totalLength,
    price,
    benefit: '커리큘럼 이용권도 함께 · 학생 문의가 오면 1개월 안에 사용, 연장 1회',
    sections: v.sections.map((s) => ({
      id: diagnosisIds[s.sectionKey],
      title: s.title,
      usageLabel:
        s.usagePercent === null
          ? ''
          : v.referenceCount === null
            ? `${s.usagePercent}%가 쓴 칸`
            : `${v.referenceCount.toLocaleString('ko-KR')}건 중 ${s.usagePercent}%가 쓴 칸`,
      status: (
        { FILLED: 'written', SUDAM_FILLS: 'suggested', BETTER_IF_WRITTEN: 'optional' } as const
      )[s.fillStatus],
      previewText: s.isLocked ? undefined : (s.body ?? ''),
      isAiDraft: s.isAiDraft,
    })),
  };
}
