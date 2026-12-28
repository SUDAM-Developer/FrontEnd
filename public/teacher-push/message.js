/** 서버 알림 본문을 표시하고 명시적으로 제공된 내부 이동 주소만 허용합니다. */
export function parsePushMessage(payload, origin) {
  if (!payload || typeof payload !== 'object') return null;
  const title = payload.notification?.title ?? payload.data?.title;
  const body = payload.notification?.body ?? payload.data?.body;
  if (typeof body !== 'string' || !body.trim()) return null;
  let path = '/home';
  const candidate = payload.data?.url ?? payload.fcmOptions?.link;
  if (typeof candidate === 'string' && candidate.trim()) {
    try {
      const url = new URL(candidate, origin);
      const base = new URL(origin);
      const root = /^\/(home|schedule|income|reports|students|settings|introduction|curriculum)$/;
      const detail = /^\/(student|report|payment\/status)\/[1-9]\d*$/;
      if (
        url.origin === base.origin &&
        !url.username &&
        !url.password &&
        !url.hash &&
        !url.search &&
        (root.test(url.pathname) || detail.test(url.pathname))
      )
        path = url.pathname;
    } catch {
      /* 주소를 확인할 수 없으면 홈으로 이동합니다. */
    }
  }
  const id = payload.fcmMessageId ?? payload.messageId;
  return {
    title: typeof title === 'string' && title.trim() ? title.trim().slice(0, 200) : '수담',
    body: body.trim().slice(0, 4000),
    url: path,
    ...(typeof id === 'string' && id ? { id: id.slice(0, 200) } : {}),
  };
}
