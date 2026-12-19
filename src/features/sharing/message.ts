import type { ApiShareResponse } from '@/apis/models';
import type { ShareKind } from '@/apis/shares';
const images: Record<ShareKind, string> = {
  TIME_CHANGE: 'dayoff',
  LESSON_PLAN: 'invitation',
  INVITE: 'invitation',
  INVITE_RESEND: 'invitation',
  LESSON_UPDATE: 'lesson-update',
  HOMEWORK: 'homework',
  MAKEUP: 'dayoff',
  SETTLEMENT_REPORT: 'report',
  PAYMENT_RESEND: 'report',
  FIRST_INVOICE: 'report',
};
/** 주소는 서버 응답만 사용하며 문서 화면이 없는 유형의 버튼을 임의로 만들지 않습니다. */
export function shareMessage(share: ApiShareResponse, kind: ShareKind, origin: string) {
  if (!share || !Number.isSafeInteger(share.shareId) || share.shareId <= 0)
    throw new Error('공유 정보를 확인할 수 없어요.');
  let base: URL, url: URL;
  try {
    base = new URL(origin);
    url = new URL(share.url);
  } catch {
    throw new Error('공유 링크를 확인할 수 없어요.');
  }
  if (
    base.protocol !== 'https:' ||
    url.protocol !== 'https:' ||
    url.origin !== base.origin ||
    url.username ||
    url.password ||
    !share.title?.trim() ||
    !share.description?.trim()
  )
    throw new Error('공유할 메시지와 링크를 확인할 수 없어요.');
  const route = url.pathname;
  const root = /^\/l\/[^/]+\/?$/;
  const studentRoot = /^\/s\/[^/]+\/?$/;
  const supported =
    kind === 'MAKEUP'
      ? /^\/l\/[^/]+\/makeup-requests\/[1-9]\d*$/.test(route)
      : ['FIRST_INVOICE', 'PAYMENT_RESEND'].includes(kind)
        ? /^\/l\/[^/]+\/invoices\/[1-9]\d*$/.test(route)
        : kind === 'SETTLEMENT_REPORT'
          ? /^\/l\/[^/]+\/reports\/[1-9]\d*$/.test(route)
          : [
              'TIME_CHANGE',
              'LESSON_UPDATE',
              'HOMEWORK',
              'INVITE',
              'INVITE_RESEND',
              'LESSON_PLAN',
            ].includes(kind) &&
            (root.test(route) ||
              (['HOMEWORK', 'INVITE', 'INVITE_RESEND'].includes(kind) && studentRoot.test(route)));
  if (!supported)
    throw new Error('받는 분이 열어볼 화면을 준비 중이에요. 아직 발송하지 않았습니다.');
  const link = { mobileWebUrl: share.url, webUrl: share.url };
  const square = kind === 'LESSON_UPDATE';
  return {
    objectType: 'feed',
    content: {
      title: share.title.slice(0, 200),
      description: share.description.slice(0, 400),
      imageUrl: new URL(`/share-thumbnails/${images[kind]}.png`, base).href,
      imageWidth: square ? 320 : 800,
      imageHeight: square ? 320 : 400,
      link,
    },
    itemContent: {
      profileText: '수담',
      profileImageUrl: new URL('/apple-touch-icon.png', base).href,
    },
    buttons: share.buttonTitle ? [{ title: share.buttonTitle.slice(0, 8), link }] : [],
    serverCallbackArgs: { shareId: String(share.shareId) },
  };
}
