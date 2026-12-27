import { teacherPushEnvironmentMessage } from './pushEnvironment';
import { updatePushToken } from '@/apis/pushTokens';
import { sessionIdentity, sessionRevision } from '@/apis/session';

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
  const registration = await navigator.serviceWorker.register(`${scope}sw.js`, { scope });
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

export async function enableTeacherPush() {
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

export async function disableTeacherPush() {
  const key = tokenKey();
  const token = key && localStorage.getItem(key);
  if (!key || !token) return;
  await updatePushToken(token, false);
  localStorage.removeItem(key);
}
