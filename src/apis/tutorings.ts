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
) {
  // 생성 요청은 응답이 유실된 경우 임의로 재전송하지 않습니다.
  const result = await request<CreatedTutoring>('/api/v1/tutorings', {
    method: 'POST',
    body,
    signal,
  });
  if (!Number.isSafeInteger(result?.tutoringId) || result.tutoringId <= 0)
    throw new Error('저장 결과를 확인하지 못했어요. 학생 목록에서 먼저 확인해 주세요.');
  return result;
}
