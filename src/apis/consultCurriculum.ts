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
      (![408, 409, 429].includes(e.status) || ['CONSULT409_2', 'CONSULT409_3'].includes(e.code)) &&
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
/** 과외 만들기에서 이름을 바꾸면 상담 학생 이름도 맞춥니다. 수정은 전체 덮어쓰기라 조회한 값을 그대로 보냅니다. */
export async function renameConsultStudent(id: number, studentName: string, signal: AbortSignal) {
  const current = await getConsult(id, signal);
  if (current.readOnly || current.studentName === studentName) return;
  const choice = ({ code, other }: NonNullable<ConsultStudent['goals']>[number]) => ({
    code,
    ...(code === 'OTHER' && other ? { other } : {}),
  });
  await request(`/api/v1/consult-students/${id}`, {
    method: 'PATCH',
    body: {
      studentName,
      gradeLevel: current.gradeLevel,
      ...(current.gradeOther ? { gradeOther: current.gradeOther } : {}),
      subject: current.subject,
      ...(current.subjectOther ? { subjectOther: current.subjectOther } : {}),
      currentLevel: choice(current.currentLevel),
      goals: current.goals.map(choice),
      period: choice(current.period),
      frequency: choice(current.frequency),
      upcomingExam: current.upcomingExam ?? '',
      consultMemo: current.consultMemo ?? '',
    },
    signal,
  });
}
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
      timeoutMs: 120_000,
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
    timeoutMs: 120_000,
  });
  if (typeof result?.text !== 'string' || !result.text.trim())
    throw new Error('캡처에서 상담 내용을 찾지 못했어요.');
  return result.text.trim();
}

/** 응답이 유실됐으면 조회로 연결 여부를 확인하고, 같은 과외에 이미 연결됐으면 완료로 봅니다. */
export async function linkCurriculumToTutoring(
  id: number,
  tutoringId: number,
  signal: AbortSignal,
) {
  positiveId(String(tutoringId));
  const current = await getCurriculum(id, signal);
  if (current.readOnly && current.tutoringId === tutoringId) return current;
  if (current.targetTutoringId !== tutoringId || current.aiStatus !== 'DONE' || current.readOnly)
    throw new Error('연결할 커리큘럼과 과외를 다시 확인해 주세요.');
  try {
    const result = parseCurriculum(
      await request<Curriculum>(`/api/v1/curricula/${positiveId(String(id))}/tutoring-link`, {
        method: 'POST',
        signal,
      }),
      id,
    );
    if (result.tutoringId !== tutoringId || !result.readOnly)
      throw new Error('연결 결과를 확인할 수 없어요.');
    return result;
  } catch (error) {
    if (signal.aborted) throw error;
    const latest = await getCurriculum(id, signal).catch(() => {
      throw error;
    });
    if (latest.readOnly && latest.tutoringId === tutoringId) return latest;
    throw error;
  }
}
