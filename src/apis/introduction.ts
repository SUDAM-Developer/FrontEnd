import { request } from './client';
import { parseIntro } from '@/features/introduction/apiModel';
import type {
  IntroResponse,
  IntroInputs,
  IntroDraftInputs,
  IntroKey,
} from '@/features/introduction/apiModel';
const path = '/api/v1/intros/me';
export async function getIntroduction(signal?: AbortSignal) {
  return parseIntro(await request<IntroResponse>(path, { signal }));
}
export async function saveIntroduction(body: IntroInputs, signal?: AbortSignal) {
  return parseIntro(await request<IntroResponse>(path, { method: 'PUT', body, signal }));
}
export async function saveIntroductionDraft(body: IntroDraftInputs, signal?: AbortSignal) {
  return parseIntro(await request<IntroResponse>(`${path}/draft`, { method: 'PUT', body, signal }));
}
/** 저장한 입력으로 8칸을 새로 만듭니다. 직접 고친 내용은 사라지고, 최대 약 25초 걸립니다. */
export async function generateIntroduction(signal?: AbortSignal) {
  return parseIntro(
    await request<IntroResponse>(`${path}/generation`, {
      method: 'POST',
      signal,
      timeoutMs: 120_000,
    }),
  );
}
export async function editIntroduction(key: IntroKey, body: string, signal?: AbortSignal) {
  if (body.length > 1000) throw new Error('소개서 내용은 칸마다 1,000자까지 입력해 주세요.');
  return parseIntro(
    await request<IntroResponse>(`${path}/sections/${key}`, {
      method: 'PATCH',
      body: { body },
      signal,
    }),
  );
}
export async function changeIntroductionLength(
  lengthMode: 'SHORT' | 'NORMAL',
  signal?: AbortSignal,
) {
  return parseIntro(
    await request<IntroResponse>(`${path}/length`, {
      method: 'PATCH',
      body: { lengthMode },
      signal,
    }),
  );
}
export async function markIntroductionCopied(signal?: AbortSignal) {
  return parseIntro(await request<IntroResponse>(`${path}/copies`, { method: 'POST', signal }));
}
