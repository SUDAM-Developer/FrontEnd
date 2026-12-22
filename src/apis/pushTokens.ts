import { request } from './client';

export function updatePushToken(token: string, enabled: boolean) {
  if (!token || token.length > 255) throw new Error('알림 토큰을 확인할 수 없어요.');
  return request<void>('/api/v1/push-tokens', {
    method: enabled ? 'POST' : 'DELETE',
    body: { token },
  });
}
