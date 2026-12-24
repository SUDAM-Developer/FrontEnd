import { request, ApiError } from './client';
import { sessionRevision, subscribeSession } from './session';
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
type CreateBody = import('@/features/tutoring/createModel').TutoringCreateRequest;
type CreateAttempt = {
  key: string;
  serialized: string;
  body: CreateBody;
  startedAt: number;
  revision: number;
  pending?: Promise<CreatedTutoring>;
  result?: CreatedTutoring;
};
let createAttempt: CreateAttempt | null = null;
subscribeSession(() => {
  createAttempt = null;
});
/** 결과를 확인하지 못한 요청은 입력을 바꾸지 않고 같은 키로만 재시도합니다. */
export function hasPendingCreation() {
  return createAttempt !== null && !createAttempt.result;
}
export function creationFailureIsFinal(error: unknown) {
  return (
    error instanceof ApiError &&
    error.status >= 400 &&
    error.status < 500 &&
    (![408, 409, 429].includes(error.status) || error.code === 'TUTORING409_4') &&
    error.code !== 'IDEMPOTENCY422_1'
  );
}
export function retryTutoringCreation(signal: AbortSignal) {
  if (!createAttempt || createAttempt.result)
    return Promise.reject(new Error('다시 확인할 저장 요청이 없어요.'));
  return createTutoring(createAttempt.body, signal);
}
export function createTutoring(body: CreateBody, signal: AbortSignal): Promise<CreatedTutoring> {
  const serialized = JSON.stringify(body);
  let attempt = createAttempt;
  if (attempt && attempt.serialized !== serialized && !attempt.result)
    return Promise.reject(
      new Error('이전 저장 결과를 먼저 확인해 주세요. 입력을 바꿔 다시 제출할 수 없어요.'),
    );
  if (attempt?.serialized === serialized && attempt.result) return Promise.resolve(attempt.result);
  if (attempt?.pending) return attempt.pending;
  if (!attempt || attempt.result) {
    if (!globalThis.crypto?.randomUUID)
      return Promise.reject(
        new Error('안전한 저장 요청을 준비하지 못했어요. 최신 브라우저에서 다시 시도해 주세요.'),
      );
    attempt = {
      key: globalThis.crypto.randomUUID(),
      serialized,
      body: JSON.parse(serialized) as CreateBody,
      startedAt: Date.now(),
      revision: sessionRevision(),
    };
    createAttempt = attempt;
  }
  const current = attempt;
  // 서버 완료 응답 보관은 24시간입니다. 만료에 가까운 요청은 재전송하지 않습니다.
  if (Date.now() - current.startedAt >= 23 * 60 * 60 * 1000)
    return Promise.reject(
      new Error(
        '이전 저장 요청의 확인 기한이 지났어요. 다시 제출하지 말고 저장 여부를 확인해 주세요.',
      ),
    );
  const pending = request<CreatedTutoring>('/api/v1/tutorings', {
    method: 'POST',
    body: current.body,
    signal,
    idempotencyKey: current.key,
  })
    .then((result) => {
      if (current.revision !== sessionRevision() || createAttempt !== current)
        throw new Error('로그인 상태가 변경됐어요. 화면을 다시 열어 주세요.');
      if (!Number.isSafeInteger(result?.tutoringId) || result.tutoringId <= 0)
        throw new Error('저장 결과를 확인하지 못했어요. 같은 요청으로 다시 확인해 주세요.');
      current.result = result;
      return result;
    })
    .catch((error: unknown) => {
      if (creationFailureIsFinal(error) && createAttempt === current) createAttempt = null;
      throw error;
    })
    .finally(() => {
      current.pending = undefined;
    });
  current.pending = pending;
  return pending;
}

/** 현재 과외에 연결된 실제 학부모 ID를 조회합니다. */
export async function getTutoringRecipients(
  id: number,
  signal?: AbortSignal,
  /** 'IF_HOMEWORK'는 숙제 알림을 켠 과외에서만 학생을 넣습니다. */
  includeStudent: boolean | 'IF_HOMEWORK' = false,
) {
  if (!Number.isSafeInteger(id) || id <= 0) throw new Error('과외를 다시 선택해 주세요.');
  type Receiver = { participantId: number; role: string; label?: 'MOTHER' | 'FATHER' | 'GUARDIAN' };
  const data = await request<{
    tutoringId: number;
    receivers: Receiver[];
    settings?: { homeworkNotifyEnabled?: boolean };
  }>(`/api/v1/tutorings/${id}`, { signal });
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
  const withStudent =
    includeStudent === 'IF_HOMEWORK'
      ? data.settings?.homeworkNotifyEnabled === true
      : includeStudent;
  return Array.from(
    new Map(
      data.receivers
        .filter((v) => v.role === 'PARENT' || (withStudent && v.role === 'STUDENT'))
        .map((v) => [
          v.participantId,
          {
            participantId: v.participantId,
            label: v.label,
            ...(v.role === 'STUDENT' ? { role: 'STUDENT' as const } : {}),
          },
        ]),
    ).values(),
  );
}

/**
 * 학부모나 학생에게 초대를 보낸 과외인지 확인합니다.
 * INVITE_PENDING은 과외를 만들면 바로 붙는 상태라, 보냈는지는 발송 기록으로 봅니다.
 */
export async function getTutoringInvited(id: number, signal?: AbortSignal) {
  const data = await request<{ receivers?: { receiveStatus?: string }[] }>(
    `/api/v1/tutorings/${id}`,
    { signal },
  );
  if (data?.receivers?.some((v) => ['APP', 'LINK'].includes(v?.receiveStatus ?? ''))) return true;
  const sent = await request<{ items?: { tutoringId?: number; kind?: string }[] }>(
    '/api/v1/shares?tab=SENT&page=0&size=50',
    { signal },
  );
  return !!sent?.items?.some(
    (v) => v?.tutoringId === id && ['INVITE', 'INVITE_RESEND'].includes(v.kind ?? ''),
  );
}
