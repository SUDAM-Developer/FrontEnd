import { createShare } from '@/apis/shares';
import type { ShareKind } from '@/apis/shares';
import type { ApiShareResponse } from '@/apis/models';
import { loadShareRecipients } from './recipients';

/**
 * 공유 창을 열기 전에 닫아도 홈 '안 보낸 카톡'에 남도록 학부모별 기록을 먼저 만듭니다.
 * 실패해도 저장과 공유는 이어져야 해서 만든 것만 돌려줍니다.
 */
export async function recordUnsentShares(
  kind: ShareKind,
  sourceId: number,
  tutoringId: number,
  signal: AbortSignal,
) {
  const payloads: Record<number, ApiShareResponse> = {};
  if (process.env.EXPO_PUBLIC_PARENT_LINKS_READY === 'false') return payloads;
  try {
    for (const { participantId } of await loadShareRecipients(tutoringId, signal))
      payloads[participantId] = await createShare(kind, sourceId, participantId, signal);
  } catch {
    /* 공유할 때 다시 만듭니다. */
  }
  return payloads;
}
