import { request } from './client';
import { INVALID_PHONE_MESSAGE, isValidPhone } from '@/utils/phone';
import {
  positiveId,
  parseDetail,
  parseSettings,
  tuitionValue,
} from '@/features/student-detail/model';
import type {
  StudentDetail,
  SharingSettings,
  ScheduledPolicy,
} from '@/features/student-detail/model';
const root = (id: string) => `/api/v1/tutorings/${positiveId(id)}`;
export async function getStudentDetail(id: string, signal?: AbortSignal) {
  return parseDetail(await request<StudentDetail>(root(id), { signal }), id);
}
export async function saveSharingSettings(id: string, body: SharingSettings, signal: AbortSignal) {
  parseSettings(body);
  return parseSettings(
    await request<SharingSettings>(`${root(id)}/settings`, {
      method: 'PATCH',
      body: {
        parentUpdateFrequency: body.parentUpdateFrequency,
        homeworkNotifyEnabled: body.homeworkNotifyEnabled,
        unpaidReminderEnabled: body.unpaidReminderEnabled,
      },
      signal,
    }),
  );
}
/** 학생 받는 사람이 없으면 만들고, 있으면 번호만 바꿉니다. */
export async function saveStudentPhone(id: string, phone: string, signal: AbortSignal) {
  if (!isValidPhone(phone)) throw new Error(INVALID_PHONE_MESSAGE);
  const result = await request<{ participantId: number }>(`${root(id)}/student-phone`, {
    method: 'PUT',
    body: { phone: phone.replace(/\D/g, '') },
    signal,
  });
  if (!Number.isSafeInteger(result?.participantId) || result.participantId <= 0)
    throw new Error('저장한 학생 정보를 확인하지 못했어요. 상세를 다시 불러와 주세요.');
  return result.participantId;
}
export async function revokeParticipantLink(
  id: string,
  participantId: number,
  signal: AbortSignal,
) {
  positiveId(String(participantId));
  await request(`${root(id)}/participants/${participantId}/link`, { method: 'DELETE', signal });
}
/** 이전 링크는 복구하지 않으며, 새 링크 공유는 INVITE_RESEND로 진행합니다. */
export async function reissueParticipantLink(
  id: string,
  participantId: number,
  signal: AbortSignal,
) {
  positiveId(String(participantId));
  await request(`${root(id)}/participants/${participantId}/link`, { method: 'POST', signal });
}
export async function changeTuition(id: string, value: string, signal: AbortSignal) {
  const tuitionFee = tuitionValue(value);
  const v = await request<ScheduledPolicy>(`${root(id)}/policies`, {
    method: 'POST',
    body: { tuitionFee },
    signal,
  });
  if (
    !v ||
    v.tuitionFee !== tuitionFee ||
    !Number.isSafeInteger(v.policyId) ||
    !Number.isSafeInteger(v.effectiveCycleNo)
  )
    throw new Error('변경 결과를 확인하지 못했어요. 다시 불러와 적용 예정 수업료를 확인해 주세요.');
  return v;
}
export async function endTutoring(id: string, createFinalReport: boolean, signal: AbortSignal) {
  const v = await request<{
    tutoringId: number;
    status: string;
    endedAt: string;
    linkExpiresAt: string | null;
  }>(`${root(id)}/end`, { method: 'POST', body: { createFinalReport }, signal });
  if (!v || v.tutoringId !== Number(id) || v.status !== 'ENDED' || !v.endedAt)
    throw new Error('종료 결과를 확인하지 못했어요. 학생 상세를 다시 불러와 주세요.');
  return v;
}
