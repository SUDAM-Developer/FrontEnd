import { request } from '@/apis/client';
import type { HomeTodos } from '@/apis/home';
import type { ShareOptions } from '@/features/sharing/ShareSheet';
import type { ShareRecipient } from '@/features/sharing/recipients';

/** '보냈어요'로 보냄 처리할 수 있는 종류만 홈에서 바로 엽니다. 나머지는 발송 기록에서 봅니다. */
const reopenable = ['INVITE', 'FIRST_INVOICE', 'LESSON_UPDATE', 'HOMEWORK', 'MAKEUP'] as const;
const PAGE_SIZE = 100;

export async function loadUnsentShare(
  unsent: NonNullable<HomeTodos['oldestUnsentShare']>,
  count: number,
  signal?: AbortSignal,
): Promise<ShareOptions | null> {
  const kind = reopenable.find((value) => value === unsent.kind);
  if (!kind) return null;
  // 할 일에는 과외와 받는 사람 호칭이 없어 발송 기록에서 찾습니다. 최신순이라 마지막 쪽에 있습니다.
  const page = Math.max(0, Math.ceil(count / PAGE_SIZE) - 1);
  const history = await request<{
    items: {
      shareId: number;
      tutoringId: number;
      recipientRole: 'PARENT' | 'STUDENT';
      recipientLabel: ShareRecipient['label'] | null;
    }[];
  }>(`/api/v1/shares?tab=NOT_SENT&page=${page}&size=${PAGE_SIZE}`, { signal });
  const item = history?.items?.find((value) => value.shareId === unsent.shareId);
  if (!item) return null;
  return {
    kind,
    sourceId: unsent.sourceId ?? undefined,
    tutoringId: item.tutoringId,
    recipients: [
      {
        participantId: unsent.participantId,
        role: item.recipientRole === 'STUDENT' ? 'STUDENT' : undefined,
        label: item.recipientLabel ?? undefined,
      },
    ],
  };
}
