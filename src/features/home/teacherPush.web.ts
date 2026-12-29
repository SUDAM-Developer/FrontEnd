import { teacherPushEnvironmentMessage } from './pushEnvironment';
import { updatePushToken } from '@/apis/pushTokens';
import { sessionIdentity, sessionRevision, subscribeSession } from '@/apis/session';
import { parsePushMessage } from '../../../public/teacher-push/message.js';
import type { TeacherPushMessage } from '../../../public/teacher-push/message.js';

const config = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
};
const vapidKey = process.env.EXPO_PUBLIC_FIREBASE_VAPID_KEY;
const scope = '/teacher-push/';
const tokenKey = () => {
  const account = sessionIdentity();
  return account ? `sudam.teacher-push.${account}` : null;
};

export function isTeacherPushEnabled() {
  try {
    const key = tokenKey();
    return (
      'Notification' in window &&
      Notification.permission === 'granted' &&
      !!key &&
      !!localStorage.getItem(key)
    );
  } catch {
    return false;
  }
}

async function activeWorker() {
  const registration = await navigator.serviceWorker.register(`${scope}sw.js`, {
    scope,
    type: 'module',
    updateViaCache: 'none',
  });
  if (!registration.active) {
    const worker = registration.installing ?? registration.waiting;
    if (!worker) throw new Error('알림을 준비하지 못했어요. 다시 시도해 주세요.');
    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => finish(false), 10000);
      const onChange = () => {
        if (worker.state === 'activated') finish(true);
        if (worker.state === 'redundant') finish(false);
      };
      const finish = (activated: boolean) => {
        clearTimeout(timeout);
        worker.removeEventListener('statechange', onChange);
        if (activated) resolve();
        else reject(new Error('알림을 준비하지 못했어요. 다시 시도해 주세요.'));
      };
      worker.addEventListener('statechange', onChange);
      onChange();
    });
  }
  return registration;
}

async function enable() {
  if (!Object.values(config).every(Boolean) || !vapidKey)
    throw new Error('웹 푸시 설정을 준비 중이에요.');
  const environmentMessage = teacherPushEnvironmentMessage({
    secure: window.isSecureContext,
    userAgent: navigator.userAgent,
    platform: navigator.platform,
    maxTouchPoints: navigator.maxTouchPoints,
    standalone:
      window.matchMedia('(display-mode: standalone)').matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true,
    notification: 'Notification' in window,
    serviceWorker: 'serviceWorker' in navigator,
    pushManager: 'PushManager' in window,
  });
  if (environmentMessage) throw new Error(environmentMessage);

  const revision = sessionRevision();
  const key = tokenKey();
  if (!key) throw new Error('다시 로그인한 뒤 알림을 설정해 주세요.');
  const prior = localStorage.getItem(key);
  // Safari는 사용자 클릭에서 즉시 권한 요청을 시작해야 합니다.
  if ((await Notification.requestPermission()) !== 'granted')
    throw new Error('알림 권한이 필요해요. 브라우저나 기기 설정에서 알림을 허용해 주세요.');

  const [{ getApps, initializeApp }, { getMessaging, getToken, isSupported }] = await Promise.all([
    import('firebase/app'),
    import('firebase/messaging'),
  ]);
  if (!(await isSupported())) throw new Error('이 브라우저는 웹 푸시를 지원하지 않아요.');
  const app =
    getApps().find(({ name }) => name === 'sudam-push') ?? initializeApp(config, 'sudam-push');
  const token = await getToken(getMessaging(app), {
    vapidKey,
    serviceWorkerRegistration: await activeWorker(),
  });
  if (revision !== sessionRevision()) throw new Error('로그인 계정이 변경됐어요.');
  if (prior && prior !== token) {
    await updatePushToken(prior, false);
    localStorage.removeItem(key);
  }
  if (revision !== sessionRevision()) throw new Error('로그인 계정이 변경됐어요.');
  await updatePushToken(token, true);
  localStorage.setItem(key, token);
}

async function disable() {
  const key = tokenKey();
  const token = key && localStorage.getItem(key);
  if (!key || !token) return;
  await updatePushToken(token, false);
  localStorage.removeItem(key);
}

/** 권한 요청 없이 현재 기기의 수신 창만 연결합니다. */
export function subscribeTeacherPush(onMessage: (message: TeacherPushMessage) => void) {
  if (!('serviceWorker' in navigator)) return () => {};
  const receive = (event: MessageEvent) => {
    if (event.origin !== window.location.origin || event.data?.type !== 'sudam.teacher-push')
      return;
    const worker = event.source as ServiceWorker | null;
    if (!isTeacherPushEnabled() || !worker?.scriptURL || event.data?.type !== 'sudam.teacher-push')
      return;
    const source = new URL(worker.scriptURL);
    if (source.origin !== window.location.origin || source.pathname !== `${scope}sw.js`) return;
    const value = event.data.message;
    const message = parsePushMessage(
      {
        notification: { title: value?.title, body: value?.body },
        data: { url: value?.url },
        messageId: value?.id,
      },
      window.location.origin,
    );
    if (message) {
      onMessage(message);
      event.ports[0]?.postMessage({ handled: true });
    }
  };
  navigator.serviceWorker.addEventListener('message', receive);
  // 이전에 허용한 기기도 새 수신 코드를 받습니다. 알림 권한·토큰 API는 자동 호출하지 않습니다.
  const update = () => {
    if (isTeacherPushEnabled()) void activeWorker().catch(() => {});
  };
  const unsubscribe = subscribeSession(update);
  update();
  return () => {
    unsubscribe();
    navigator.serviceWorker.removeEventListener('message', receive);
  };
}

let changing: { enabled: boolean; promise: Promise<void> } | null = null;
function change(enabled: boolean) {
  if (changing)
    return changing.enabled === enabled
      ? changing.promise
      : Promise.reject(new Error('알림 설정을 처리 중이에요. 잠시 뒤 다시 시도해 주세요.'));
  const promise = (enabled ? enable() : disable()).finally(() => {
    if (changing?.promise === promise) changing = null;
    window.dispatchEvent?.(new Event('sudam-push-state'));
  });
  changing = { enabled, promise };
  return promise;
}
export const enableTeacherPush = () => change(true);
export const disableTeacherPush = () => change(false);

/** 로그아웃 전 현재 기기의 토큰과 브라우저 구독을 정리합니다. */
export async function releaseTeacherPush() {
  const key = tokenKey();
  const token = key && localStorage.getItem(key);
  try {
    if (token) await updatePushToken(token, false);
  } finally {
    try {
      const registration = await navigator.serviceWorker?.getRegistration?.(scope);
      const subscription = await registration?.pushManager.getSubscription();
      await subscription?.unsubscribe();
    } finally {
      if (key) localStorage.removeItem(key);
    }
  }
}

/** 브라우저 설정에서 권한을 바꾸거나 앱으로 돌아온 경우도 표시 상태에 반영합니다. */
export function subscribeTeacherPushState(notify: () => void) {
  let disposed = false;
  let permission: PermissionStatus | undefined;
  const changed = () => notify();
  const unsubscribe = subscribeSession(changed);
  window.addEventListener('focus', changed);
  window.addEventListener('storage', changed);
  window.addEventListener('sudam-push-state', changed);
  document.addEventListener('visibilitychange', changed);
  void navigator.permissions
    ?.query({ name: 'notifications' })
    .then((value) => {
      if (!disposed) {
        permission = value;
        permission.addEventListener('change', changed);
      }
    })
    .catch(() => {});
  return () => {
    disposed = true;
    unsubscribe();
    permission?.removeEventListener('change', changed);
    window.removeEventListener('focus', changed);
    window.removeEventListener('storage', changed);
    window.removeEventListener('sudam-push-state', changed);
    document.removeEventListener('visibilitychange', changed);
  };
}
