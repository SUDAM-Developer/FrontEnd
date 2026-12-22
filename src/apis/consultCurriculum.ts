import { request, ApiError } from './client';
import { subscribeSession } from './session';
import { positiveId } from '@/features/student-detail/model';
import { parseConsult, parseCurriculum } from '@/features/curriculum/apiModel';
import type { ConsultInput, ConsultStudent, Curriculum } from '@/features/curriculum/apiModel';
export type CurriculumHandoff = {
  curriculumId: number;
  consultStudentId: number;
  student: {
    name: string;
    gradeLevel: number;
    gradeOther?: string;
    subjects: string[];
    subjectOther?: string;
  };
  textbooks: {
    name: string;
    progressUnit: string;
    customUnitLabel?: string;
    startPosition: number;
  }[];
  schedules: { dayOfWeek: number; startTime: string; endTime: string }[];
  policy: {
    settlementSessionCount: number;
    paymentTiming: 'PREPAID' | 'POSTPAID';
    tuitionFee: number;
  };
  account: {
    bankCode?: string;
    bankName: string;
    accountNumber: string;
    accountHolder: string;
  } | null;
};
let attempt: { body: string; key: string; id?: number } | null = null;
subscribeSession(() => {
  attempt = null;
});
export async function saveConsult(body: ConsultInput, id: number | undefined, signal: AbortSignal) {
  if (id !== undefined) {
    positiveId(String(id));
    const current = await getConsult(id, signal);
    if (current.readOnly) throw new Error('이미 과외로 연결된 학생 정보는 수정할 수 없어요.');
    return request<{ consultStudentId: number; curriculumId: number | null; readOnly: boolean }>(
      `/api/v1/consult-students/${id}`,
      { method: 'PATCH', body, signal },
    );
  }
  const serialized = JSON.stringify(body);
  if (attempt?.id && attempt.body !== serialized) attempt = null;
  if (attempt && attempt.body !== serialized)
    throw new Error('이전 학생 저장 결과를 먼저 확인해 주세요. 같은 입력으로 다시 시도해 주세요.');
  if (!attempt) {
    if (!globalThis.crypto?.randomUUID) throw new Error('저장을 안전하게 준비하지 못했어요.');
    attempt = { body: serialized, key: crypto.randomUUID() };
  }
  const current = attempt;
  if (current.id) return { consultStudentId: current.id, curriculumId: null, readOnly: false };
  try {
    const v = await request<{
      consultStudentId: number;
      curriculumId: number | null;
      readOnly: boolean;
    }>('/api/v1/consult-students', { method: 'POST', body, idempotencyKey: current.key, signal });
    if (attempt !== current) throw new Error('로그인 상태가 바뀌었어요.');
    if (!Number.isSafeInteger(v?.consultStudentId) || v.consultStudentId < 1)
      throw new Error('저장된 학생을 확인할 수 없어요.');
    current.id = v.consultStudentId;
    return v;
  } catch (e) {
    if (
      e instanceof ApiError &&
      e.status >= 400 &&
      e.status < 500 &&
      ![408, 409, 429].includes(e.status) &&
      e.code !== 'IDEMPOTENCY422_1'
    )
      attempt = null;
    throw e;
  }
}
export const getConsult = async (id: number, signal?: AbortSignal) =>
  parseConsult(
    await request<ConsultStudent>(`/api/v1/consult-students/${positiveId(String(id))}`, { signal }),
    id,
  );
export const getCurriculum = async (id: number, signal?: AbortSignal) =>
  parseCurriculum(
    await request<Curriculum>(`/api/v1/curricula/${positiveId(String(id))}`, { signal }),
    id,
  );
export const generateCurriculum = async (id: number, signal: AbortSignal) =>
  parseCurriculum(
    await request<Curriculum>(`/api/v1/consult-students/${positiveId(String(id))}/curriculum`, {
      method: 'POST',
      signal,
    }),
  );
export const editCurriculum = async (
  id: number,
  body: { mainTextbookId?: number; stages?: { sortOrder: number; content: string }[] },
  signal: AbortSignal,
) =>
  parseCurriculum(
    await request<Curriculum>(`/api/v1/curricula/${positiveId(String(id))}`, {
      method: 'PATCH',
      body,
      signal,
    }),
    id,
  );
export async function handoffCurriculum(id: number, signal: AbortSignal) {
  const v = await request<CurriculumHandoff>(
    `/api/v1/curricula/${positiveId(String(id))}/handoff`,
    { method: 'POST', signal },
  );
  if (
    !v ||
    v.curriculumId !== id ||
    !Number.isSafeInteger(v.consultStudentId) ||
    !v.student ||
    !Array.isArray(v.textbooks) ||
    !v.textbooks.length ||
    !Array.isArray(v.schedules) ||
    !v.policy
  )
    throw new Error('과외로 이어갈 정보를 확인할 수 없어요.');
  return v;
}

export async function extractConsultMemo(image: File, signal: AbortSignal) {
  if (!['image/png', 'image/jpeg'].includes(image.type) || image.size === 0)
    throw new Error('PNG 또는 JPEG 이미지를 선택해 주세요.');
  if (image.size > 5 * 1024 * 1024) throw new Error('5MB 이하의 이미지를 선택해 주세요.');

  const body = new FormData();
  body.append('image', image);
  const result = await request<{ text: string }>('/api/v1/consult-students/memo-extractions', {
    method: 'POST',
    body,
    signal,
  });
  if (typeof result?.text !== 'string' || !result.text.trim())
    throw new Error('캡처에서 상담 내용을 찾지 못했어요.');
  return result.text.trim();
}
