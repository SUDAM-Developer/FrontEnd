import type { IntroductionStatus } from '@/components/IntroductionDiagnosisCard';
export const preparationSteps = [
  { id: 'introduction', title: '소개서 만들기', description: '무료 진단과 미리보기부터' },
  { id: 'student', title: '학생 정보 넣기', description: '학생을 찾으면 상담에서 들은 내용으로' },
  { id: 'curriculum', title: '커리큘럼 받기', description: '교재, 수업 횟수, 기간별 진도' },
  { id: 'tutoring', title: '과외 만들기', description: '운영 방식 유형 확인, 학부모님 초대' },
] as const;
export type PreparationStep = (typeof preparationSteps)[number]['id'];
export type PreparationState = {
  introduction: IntroductionStatus;
  completed: PreparationStep[];
  /** 완료 수와 다음 추천 단계는 별도입니다. 완료한 내용을 다시 확인할 수도 있습니다. */
  activeStep?: PreparationStep;
  diagnosisDescription?: string;
  studentDescription?: string;
  completedCount?: number;
  subtitles?: Partial<Record<PreparationStep, string>>;
  serverHighlight?: boolean;
  canHide?: boolean;
};
export function preparationCount(completed: PreparationStep[]) {
  return preparationSteps.filter((step) => completed.includes(step.id)).length;
}
export function activePreparationStep(value: PreparationState): PreparationStep | undefined {
  return value.serverHighlight
    ? value.activeStep
    : (value.activeStep ?? preparationSteps.find((step) => !value.completed.includes(step.id))?.id);
}
