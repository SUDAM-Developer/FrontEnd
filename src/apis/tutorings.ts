import { request } from './client';
import type { ApiTutoringListResponse } from './models';

/** 수업 중인 과외의 학생 목록. Swagger의 Item 이름 충돌은 백엔드 실제 DTO로 확인했습니다. */
export const getTutorings = (signal?: AbortSignal) =>
  request<ApiTutoringListResponse>('/api/v1/tutorings?status=ACTIVE', { signal });

export type CreatedTutoring = {
  tutoringId: number;
  cycleId: number;
  firstInvoice?: { invoiceId: number } | null;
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

/** 현재 과외에 연결된 실제 학부모 ID를 조회합니다. */
export async function getTutoringRecipients(id: number, signal?: AbortSignal) {
  if (!Number.isSafeInteger(id) || id <= 0) throw new Error('과외를 다시 선택해 주세요.');
  type Receiver = { participantId: number; role: string; label?: 'MOTHER' | 'FATHER' | 'GUARDIAN' };
  const data = await request<{ tutoringId: number; receivers: Receiver[] }>(
    `/api/v1/tutorings/${id}`,
    { signal },
  );
  if (
    !data ||
    data.tutoringId !== id ||
    !Array.isArray(data.receivers) ||
    data.receivers.some(
      (v) =>
        !v ||
        !Number.isSafeInteger(v.participantId) ||
        v.participantId <= 0 ||
        !['PARENT', 'STUDENT'].includes(v.role),
    )
  )
    throw new Error('과외의 학부모 정보를 확인할 수 없어요.');
  return Array.from(
    new Map(
      data.receivers
        .filter((v) => v.role === 'PARENT')
        .map((v) => [v.participantId, { participantId: v.participantId, label: v.label }]),
    ).values(),
  );
}
