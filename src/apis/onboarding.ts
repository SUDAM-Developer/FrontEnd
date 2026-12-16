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

export async function chooseOnboardingStage(stage: 'PREPARING' | 'TEACHING', signal?: AbortSignal) {
  return parsePreparation(
    await request<PreparationResponse>('/api/v1/users/me/onboarding-stage', {
      method: 'PUT',
      body: { stage },
      signal,
    }),
  );
}
