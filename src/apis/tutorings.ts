import { request } from './client';
import type { ApiTutoringListResponse } from './models';

/** 수업 중인 과외의 학생 목록. Swagger의 Item 이름 충돌은 백엔드 실제 DTO로 확인했습니다. */
export const getTutorings = (signal?: AbortSignal) =>
  request<ApiTutoringListResponse>('/api/v1/tutorings?status=ACTIVE', { signal });

export type CreatedTutoring = {
  tutoringId: number;
  cycleId: number;
  studentInviteQueued: boolean;
  participants: {
    participantId: number;
    role: 'PARENT' | 'STUDENT';
    label?: 'MOTHER' | 'FATHER' | 'GUARDIAN';
    linkUrl: string;
  }[];
};
export async function createTutoring(
  body: import('@/features/tutoring/createModel').TutoringCreateRequest,
  signal: AbortSignal,
  idempotencyKey: string,
) {
  // 서버가 Idempotency-Key(UUID) 헤더를 요구합니다. 같은 제출의 재시도에는 같은 키를 씁니다.
  const result = await request<CreatedTutoring>('/api/v1/tutorings', {
    method: 'POST',
    body,
    signal,
    idempotencyKey,
  });
  if (!Number.isSafeInteger(result?.tutoringId) || result.tutoringId <= 0)
    throw new Error('저장 결과를 확인하지 못했어요. 학생 목록에서 먼저 확인해 주세요.');
  return result;
}
