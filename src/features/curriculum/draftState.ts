/** 편집 또는 저장 중에는 계획서 발송, 과외 연결 및 다시 만들기를 막습니다. */
export function draftActionDisabled(edits: Record<number, string> | null, pending: boolean) {
  return pending || edits !== null;
}
