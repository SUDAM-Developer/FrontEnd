export type CurriculumPass = {
  passId: number;
  status: 'AVAILABLE' | 'USED' | 'EXPIRED';
  expiresAt: string;
  extended: boolean;
  extendable: boolean;
  usedStudentName: string | null;
};
export function parsePass(v: CurriculumPass) {
  if (
    !v ||
    !Number.isSafeInteger(v.passId) ||
    v.passId <= 0 ||
    !['AVAILABLE', 'USED', 'EXPIRED'].includes(v.status) ||
    !v.expiresAt ||
    !Number.isFinite(new Date(v.expiresAt).getTime()) ||
    typeof v.extended !== 'boolean' ||
    typeof v.extendable !== 'boolean' ||
    (v.usedStudentName !== null && typeof v.usedStudentName !== 'string') ||
    (v.extendable && (v.status !== 'AVAILABLE' || v.extended))
  )
    throw new Error('커리큘럼 이용권 정보를 확인할 수 없어요. 다시 불러와 주세요.');
  return v;
}
export function parsePasses(v: {
  availableCount: number;
  hasPendingRequest: boolean;
  items?: CurriculumPass[];
}) {
  if (
    !v ||
    !Number.isSafeInteger(v.availableCount) ||
    v.availableCount < 0 ||
    typeof v.hasPendingRequest !== 'boolean' ||
    !Array.isArray(v.items)
  )
    throw new Error('커리큘럼 이용권 목록을 확인할 수 없어요.');
  const items = v.items.map(parsePass);
  if (new Set(items.map((p) => p.passId)).size !== items.length)
    throw new Error('커리큘럼 이용권 목록을 확인할 수 없어요.');
  return { ...v, items };
}
