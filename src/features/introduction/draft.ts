export type DraftSectionKey =
  'headline' | 'about' | 'method' | 'fit' | 'curriculum' | 'management' | 'achievement' | 'guide';

export type DraftMode = 'short' | 'normal';

/** 초안 칸의 표시 순서입니다. short가 true인 칸만 "짧게 · 핵심 5칸"에 나옵니다. */
export const draftSections: readonly { key: DraftSectionKey; label: string; short: boolean }[] = [
  { key: 'headline', label: '한줄 소개', short: true },
  { key: 'about', label: '선생님 소개', short: true },
  { key: 'method', label: '수업 방식', short: true },
  { key: 'fit', label: '잘 맞는 학생', short: false },
  { key: 'curriculum', label: '커리큘럼 · 교재', short: false },
  { key: 'management', label: '관리 방식', short: true },
  { key: 'achievement', label: '성과 · 내 경험', short: false },
  { key: 'guide', label: '수업 안내 · 상담', short: true },
];

export type IntroductionDraft = Record<DraftSectionKey, string>;

export const draftModes: readonly { mode: DraftMode; label: string }[] = [
  { mode: 'short', label: '짧게 · 핵심 5칸' },
  { mode: 'normal', label: '보통 · 8칸 모두' },
];

export const sectionsFor = (mode: DraftMode) =>
  draftSections.filter((section) => mode === 'normal' || section.short);

/** 줄 끝 공백과 빈 줄을 뺀 글자 수입니다. */
const countChars = (text: string) => text.replace(/[ \t]+$/gm, '').replace(/\n{2,}/g, '\n').length;

/** 안내 문구에 보여 주는 글자 수. 8칸 전체를 기준으로 합니다. */
export const countDraftChars = (draft: IntroductionDraft) =>
  draftSections.reduce((sum, { key }) => sum + countChars(draft[key]), 0);

/** 복사하기에 쓰는 글. 지금 보이는 칸만 순서대로 이어 붙입니다. */
export const draftToText = (draft: IntroductionDraft, mode: DraftMode) =>
  sectionsFor(mode)
    .map(({ label, key }) => `[${label}]\n${draft[key]}`)
    .join('\n\n');

export type RegenerateDraft = (signal: AbortSignal) => Promise<IntroductionDraft>;

/** 시안에 그려진 예시 초안입니다. 화면 비교에만 사용합니다. */
export const sampleDraft: IntroductionDraft = {
  headline: '기초부터 차근차근, 고등 영어 1:1 과외 선생님 한서윤입니다.',
  about:
    '이화여대 영어교육과 재학 중입니다. 고등학교 때 영어는 내신과 모의고사 모두 1등급을 유지했습니다. 숙제는 양보다 끝까지 해 오는 습관을 중요하게 봅니다. 정식 과외는 처음이라, 한 명 한 명에게 더 많은 시간을 쓰려고 합니다.',
  method:
    '자주 나오는 유형부터 다지고, 매주 시간을 재고 푸는 연습을 합니다. 90분 수업은 숙제 확인 10분 → 개념 30분 → 문제 풀이 35분 → 오늘 정리 15분 순서로 진행합니다.',
  fit: '기초가 비어 있어 처음부터 다시 잡고 싶은 학생과 특히 잘 맞습니다. 고등 학생을 가르치며, 처음 2주는 학생 속도에 맞춰 천천히 시작합니다.',
  curriculum:
    '첫 상담에서 지금 성적과 목표, 다가오는 시험을 듣고 기간별 계획을 짜 드립니다. 교재는 수준에 맞춰 수능특강 영어, Grammar Zone 기본 등에서 고르고, 진도는 매 수업 기록해 언제든 확인하실 수 있습니다.',
  management:
    '숙제는 다음 수업 첫 10분에 함께 확인하고, 틀린 문제는 유형별로 모아 다시 풀게 합니다. 매 수업이 끝나면 오늘 진도와 숙제를 학부모님께 카톡으로 정리해 보내드립니다. 8회 수업마다 정산 리포트로 그동안의 변화를 숫자로 보여 드립니다.',
  achievement:
    '아직 과외 성과는 없지만, 제가 성적을 올릴 때 효과를 본 공부법을 그대로 알려 드립니다. 첫 정산 때 숙제 수행률과 진도 변화로 결과를 보여 드리겠습니다.',
  guide:
    '대면 · 화상 수업 모두 가능합니다. 문의 주실 때 학년, 최근 성적, 원하는 요일을 알려 주세요. 15분 상담 → 시범 수업 → 수업 확정 순서로 진행합니다.\n\nQ. 숙제는 얼마나 내나요? \n30분 안에 끝낼 수 있는 양으로 냅니다.\nQ. 수업을 빠지면요? \n미리 알려 주시면 보강 날짜 후보를 보내 드립니다.',
};
