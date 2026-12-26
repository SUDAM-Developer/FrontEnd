import type { PreparationState, PreparationStep } from './preparation';
export type PreparationTarget = {
  screen:
    | 'INTRO_INPUT'
    | 'INTRO_PREVIEW'
    | 'INTRO_FULL'
    | 'STUDENT_INFO'
    | 'CURRICULUM'
    | 'TUTORING_FROM_CURRICULUM'
    | 'STUDENT_TAB';
  consultStudentId?: number | null;
  curriculumId?: number | null;
};
export type PreparationResponse = {
  stage: 'PREPARING' | 'TEACHING' | null;
  tabsLocked: boolean;
  card: {
    completedCount: number;
    canHide: boolean;
    steps: {
      stepNo: number;
      done: boolean;
      highlight: boolean;
      subtitle: string;
      target: PreparationTarget;
    }[];
  } | null;
  introCard: {
    state: 'NONE' | 'DIAGNOSED' | 'PENDING' | 'UNLOCKED';
    filledCount: number;
    sectionCount: number;
    price: number;
  } | null;
  pass: { passId: number; expiresAt: string } | null;
};
export const stepIds: PreparationStep[] = ['introduction', 'student', 'curriculum', 'tutoring'];
const targets = [
  'INTRO_INPUT',
  'INTRO_PREVIEW',
  'INTRO_FULL',
  'STUDENT_INFO',
  'CURRICULUM',
  'TUTORING_FROM_CURRICULUM',
  'STUDENT_TAB',
];
export function parsePreparation(v: PreparationResponse): PreparationResponse {
  const card = v?.card,
    intro = v?.introCard;
  if (
    !v ||
    ![null, 'PREPARING', 'TEACHING'].includes(v.stage) ||
    typeof v.tabsLocked !== 'boolean' ||
    card === undefined ||
    intro === undefined ||
    (card !== null &&
      (!Number.isInteger(card.completedCount) ||
        card.completedCount < 0 ||
        card.completedCount > 4 ||
        typeof card.canHide !== 'boolean' ||
        !Array.isArray(card.steps) ||
        card.steps.length !== 4 ||
        new Set(card.steps.map((s) => s?.stepNo)).size !== 4 ||
        card.steps.some(
          (s) =>
            !s ||
            ![1, 2, 3, 4].includes(s.stepNo) ||
            typeof s.done !== 'boolean' ||
            typeof s.highlight !== 'boolean' ||
            typeof s.subtitle !== 'string' ||
            !s.target ||
            !targets.includes(s.target.screen),
        ) ||
        card.steps.filter((s) => s.done).length !== card.completedCount ||
        card.steps.filter((s) => s.highlight).length > 1)) ||
    (intro !== null &&
      (!['NONE', 'DIAGNOSED', 'PENDING', 'UNLOCKED'].includes(intro.state) ||
        !Number.isSafeInteger(intro.filledCount) ||
        !Number.isSafeInteger(intro.sectionCount) ||
        intro.filledCount < 0 ||
        intro.sectionCount < 1 ||
        intro.filledCount > intro.sectionCount ||
        !Number.isSafeInteger(intro.price) ||
        intro.price < 0))
  )
    throw new Error('첫 과외 준비 상태를 확인할 수 없어요. 다시 시도해 주세요.');
  return v;
}
/** 진단 결과는 첫 과외 준비 카드의 표시 여부와 독립적으로 유지합니다. */
export function homeIntroductionCard(v: PreparationResponse) {
  const intro = v.introCard;
  if (!intro || !['DIAGNOSED', 'PENDING'].includes(intro.state)) return undefined;
  return {
    status: intro.state === 'PENDING' ? ('pending' as const) : ('saved' as const),
    description:
      intro.state === 'PENDING'
        ? '소개서 전문 입금을 확인하고 있어요.'
        : `${intro.sectionCount}칸 중 ${intro.filledCount}칸 완성 · 소개서 전문 받기 ${intro.price.toLocaleString('ko-KR')}원`,
  };
}

export function preparationView(v: PreparationResponse): PreparationState | undefined {
  if (!v.card) return undefined;
  const intro = v.introCard;
  const first = v.card.steps.find((s) => s.stepNo === 1)!;
  return {
    introduction: intro
      ? (
          {
            NONE: 'not-started',
            DIAGNOSED: 'saved',
            PENDING: 'pending',
            UNLOCKED: 'approved',
          } as const
        )[intro.state]
      : first.done && first.target.screen === 'INTRO_FULL'
        ? 'approved'
        : 'not-started',
    completed: v.card.steps.filter((s) => s.done).map((s) => stepIds[s.stepNo - 1]),
    completedCount: v.card.completedCount,
    activeStep: v.card.steps.find((s) => s.highlight)
      ? stepIds[v.card.steps.find((s) => s.highlight)!.stepNo - 1]
      : undefined,
    serverHighlight: true,
    subtitles: Object.fromEntries(v.card.steps.map((s) => [stepIds[s.stepNo - 1], s.subtitle])),
    canHide: v.card.canHide,
    // 승인 대기와 승인 문구는 카드의 기본 문구를 씁니다. 전문이 열리면 introCard가 없습니다.
    diagnosisDescription:
      intro && intro.state !== 'PENDING'
        ? `${intro.sectionCount}칸 중 ${intro.filledCount}칸 완성 · 소개서 전문 받기 ${intro.price.toLocaleString('ko-KR')}원`
        : undefined,
  };
}
