import { ApiError, request } from './client';
import { parsePublicTutoring } from '@/features/parent-links/publicModel';

/** 첫 열람은 초대 수락을 기록하므로 학생이 링크를 열었을 때만 조회합니다. */
export async function getStudentLink(token: string, signal: AbortSignal) {
  if (!token.trim()) throw new Error('학생 링크를 확인해 주세요.');
  try {
    return parsePublicTutoring(
      await request<unknown>(`/api/v1/student-links/${encodeURIComponent(token)}`, {
        auth: false,
        credentials: 'omit',
        signal,
      }),
    );
  } catch (error) {
    if (error instanceof ApiError && [401, 403, 404].includes(error.status))
      throw new Error('학생 링크를 사용할 수 없어요. 선생님께 새 링크를 요청해 주세요.', {
        cause: error,
      });
    throw error;
  }
}
