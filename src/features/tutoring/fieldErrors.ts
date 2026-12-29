export const TUTORING_FIELD_ERRORS = 'tutoring-field-errors';
export const TUTORING_INVITE_INPUT = 'tutoring-invite-input';
export type TutoringFieldErrors = Partial<
  Record<'studentName' | 'holder', { value: string; message: string }>
>;
/** 오류가 발생한 값에만 서버 안내를 붙입니다. 다른 값으로 고치면 바로 해제합니다. */
export function matchingFieldError(
  errors: unknown,
  field: 'studentName' | 'holder',
  value: string,
) {
  const entry = (errors as TutoringFieldErrors | undefined)?.[field];
  return entry?.value === value.trim() ? entry.message : undefined;
}
