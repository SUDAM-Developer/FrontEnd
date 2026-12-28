import { request } from './client';
import { getSettings } from './users';
import { parsePass, parsePasses } from '@/features/curriculum/model';
import type { CurriculumPass } from '@/features/curriculum/model';
import { positiveId } from '@/features/student-detail/model';
export async function getCurriculumPasses(signal?: AbortSignal) {
  return parsePasses((await getSettings(signal)).curriculumPass);
}
/** 연장 성공 응답이 유실되면 재조회만 합니다. 자동 POST 재시도는 하지 않습니다. */
export async function extendCurriculumPass(id: string, signal: AbortSignal) {
  positiveId(id);
  const current = (await getCurriculumPasses(signal)).items.find((p) => String(p.passId) === id);
  if (!current?.extendable)
    throw new Error('이용권을 연장할 수 없어요. 최신 상태를 다시 확인해 주세요.');
  try {
    const result = parsePass(
      await request<CurriculumPass>(`/api/v1/curriculum-passes/${id}/extensions`, {
        method: 'POST',
        signal,
      }),
    );
    if (result.passId !== Number(id) || !result.extended || result.extendable)
      throw new Error('연장 결과를 확인하지 못했어요. 이용권을 다시 불러와 주세요.');
    return result;
  } catch (error) {
    if (signal.aborted) throw error;
    try {
      const recovered = (await getCurriculumPasses(signal)).items.find(
        (p) => String(p.passId) === id,
      );
      if (recovered?.extended && !recovered.extendable && recovered.expiresAt > current.expiresAt)
        return recovered;
    } catch {
      // 조회도 실패하면 원래 오류를 유지합니다. 연장 요청을 반복하지 않습니다.
    }
    throw error;
  }
}
