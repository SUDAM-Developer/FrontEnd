import { request } from './client';
import { parsePreparation } from '@/features/home/preparationModel';
import type { PreparationResponse } from '@/features/home/preparationModel';
export async function getPreparation(signal?: AbortSignal) {
  return parsePreparation(await request<PreparationResponse>('/api/v1/onboarding', { signal }));
}
export async function hidePreparation(signal?: AbortSignal) {
  return parsePreparation(
    await request<PreparationResponse>('/api/v1/onboarding', {
      method: 'PATCH',
      body: { cardHidden: true },
      signal,
    }),
  );
}
/** T-23에서 고른 단계를 저장합니다. 같은 값을 다시 보내도 됩니다. */
export async function saveOnboardingStage(stage: 'PREPARING' | 'TEACHING', signal?: AbortSignal) {
  await request('/api/v1/users/me/onboarding-stage', {
    method: 'PUT',
    body: { stage },
    signal,
  });
}
