export const termsItems = [
  { id: 'service', label: '서비스 이용약관', title: '서비스 이용약관' },
  { id: 'privacy', label: '개인정보 수집 ∙ 이용', title: '개인정보 수집 · 이용' },
  { id: 'contacts', label: '학부모 ∙ 학생 연락처 처리', title: '학부모 · 학생 연락처 처리' },
] as const;

export type TermId = (typeof termsItems)[number]['id'];
/** 동의 항목이 아니라 링크로만 여는 전문입니다. */
export type DocumentId = TermId | 'policy';
export const policyTitle = '개인정보처리방침';
/** 전문 시트 제목입니다. 동의 항목 이름에서 [필수]를 뺀 이름을 씁니다. */
export const documentTitle = (id: DocumentId) =>
  id === 'policy' ? policyTitle : termsItems.find((item) => item.id === id)!.title;
/** 화면 내부 모델입니다. 백엔드 요청 형식은 API 확정 후 변환합니다. */
export type TermsConsent = Record<TermId, boolean>;
export type SaveTerms = (consent: TermsConsent, signal: AbortSignal) => Promise<void>;
export type TermsDocuments = Partial<Record<DocumentId, string>>;
