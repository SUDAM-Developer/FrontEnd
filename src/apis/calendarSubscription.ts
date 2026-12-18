import { request } from './client';
export type CalendarSubscription = {
  feedUrl: string;
  webcalUrl: string;
  googleUrl: string;
  issuedAt: string;
};
export function parseCalendarSubscription(value: CalendarSubscription): CalendarSubscription {
  try {
    const feed = new URL(value.feedUrl),
      apple = new URL(value.webcalUrl),
      google = new URL(value.googleUrl);
    if (
      feed.protocol !== 'https:' ||
      !/\/cal\/[^/]+\.ics$/.test(feed.pathname) ||
      feed.username ||
      feed.password ||
      apple.protocol !== 'webcal:' ||
      apple.host !== feed.host ||
      apple.pathname !== feed.pathname ||
      apple.search !== feed.search ||
      google.protocol !== 'https:' ||
      google.hostname !== 'calendar.google.com' ||
      google.username ||
      google.password
    )
      throw new Error();
    return value;
  } catch {
    throw new Error('캘린더 구독 주소를 확인할 수 없어요. 다시 불러와 주세요.');
  }
}
/** 기존 구독 주소를 재사용합니다. 주소 재발급으로 기존 구독을 끊지 않습니다. */
export async function getCalendarSubscription(signal?: AbortSignal) {
  return parseCalendarSubscription(
    await request<CalendarSubscription>('/api/v1/calendar-subscriptions/me', {
      method: 'POST',
      signal,
    }),
  );
}

export async function reissueCalendarSubscription(signal: AbortSignal) {
  return parseCalendarSubscription(
    await request<CalendarSubscription>('/api/v1/calendar-subscriptions/me/reissue', {
      method: 'POST',
      signal,
    }),
  );
}

export async function getParentCalendarSubscription(token: string, signal?: AbortSignal) {
  if (!token.trim()) throw new Error('학부모 링크를 확인해 주세요.');
  return parseCalendarSubscription(
    await request<CalendarSubscription>(
      `/api/v1/links/${encodeURIComponent(token)}/calendar-subscription`,
      { method: 'POST', auth: false, credentials: 'omit', signal },
    ),
  );
}
