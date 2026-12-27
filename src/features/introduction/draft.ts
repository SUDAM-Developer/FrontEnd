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

/** 안내 문구에 보여 주는 글자 수. 넘겨받은 칸만 세고, 없으면 8칸 전체를 셉니다. */
export const countDraftChars = (
  draft: IntroductionDraft,
  sections: readonly { key: DraftSectionKey }[] = draftSections,
) => sections.reduce((sum, { key }) => sum + countChars(draft[key]), 0);

/** 복사하기에 쓰는 글. 지금 보이는 칸만 순서대로 이어 붙입니다. */
export const draftToText = (draft: IntroductionDraft, mode: DraftMode) =>
  sectionsFor(mode)
    .map(({ label, key }) => `[${label}]\n${draft[key]}`)
    .join('\n\n');

export type RegenerateDraft = (signal: AbortSignal) => Promise<IntroductionDraft>;
