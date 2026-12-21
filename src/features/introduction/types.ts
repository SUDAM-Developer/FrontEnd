export type DiagnosisSectionId =
  | 'headline'
  | 'teacher'
  | 'lesson'
  | 'student'
  | 'curriculum'
  | 'management'
  | 'experience'
  | 'consultation';
export type DiagnosisSection = {
  id: DiagnosisSectionId;
  title: string;
  usageLabel: string;
  status: 'written' | 'suggested' | 'optional';
  /** 무료 공개 항목에만 내용이 들어옵니다. 잠긴 전문을 프론트로 내려주지 않습니다. */
  previewText?: string;
  previewNote?: string;
  /** previewNote에서 진하게 보여 줄 부분 */
  previewHighlight?: string;
  isAiDraft?: boolean;
};
export type IntroductionDiagnosis = {
  profileLabel: string;
  comparisonLabel: string;
  inputCount: number;
  estimatedCharacters: number;
  price: number;
  benefit: string;
  sections: DiagnosisSection[];
};
export type DiagnosisResource =
  | { status: 'loading' }
  | { status: 'error'; message?: string }
  | { status: 'ready'; data: IntroductionDiagnosis };
export type IntroductionPaymentStatus = 'unpaid' | 'pending';
