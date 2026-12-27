import { ApiError, request } from './client';
import {
  parseLessonUpdate,
  parseSessionHomework,
} from '@/features/parent-links/sessionDocumentModel';
export async function getSessionDocument(
  token: string,
  sessionId: string,
  kind: 'lesson-update' | 'homework',
  audience: 'parent' | 'student',
  signal: AbortSignal,
) {
  if (
    !token.trim() ||
    !/^[1-9]\d*$/.test(sessionId) ||
    !Number.isSafeInteger(Number(sessionId)) ||
    (kind === 'lesson-update' && audience !== 'parent')
  )
    throw new Error('수업 링크 주소를 확인해 주세요.');
  const root = audience === 'parent' ? 'links' : 'student-links';
  try {
    const value = await request<unknown>(
      `/api/v1/${root}/${encodeURIComponent(token)}/sessions/${sessionId}/${kind}`,
      { auth: false, credentials: 'omit', signal },
    );
    return kind === 'lesson-update'
      ? ({ kind, data: parseLessonUpdate(value) } as const)
      : ({ kind, data: parseSessionHomework(value) } as const);
  } catch (error) {
    if (error instanceof ApiError && [401, 403, 404].includes(error.status))
      throw new Error(
        '링크가 만료되었거나 수업 안내를 찾을 수 없어요. 선생님께 새 링크를 요청해 주세요.',
        { cause: error },
      );
    throw error;
  }
}
