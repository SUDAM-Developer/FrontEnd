import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';
import { parsePushMessage } from '../public/teacher-push/message.js';
import { teacherPushEnvironmentMessage } from '../src/features/home/pushEnvironment.ts';
import { shareMessage } from '../src/features/sharing/message.ts';
const compile = (s) =>
  ts.transpileModule(s, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
const pushSource = compile(
  await readFile(new URL('../src/features/home/teacherPush.web.ts', import.meta.url), 'utf8'),
);
function pushRuntime() {
  const dom = new Map();
  const values = new Map(),
    calls = [],
    listeners = new Map(),
    changes = new Set();
  let permissions = 0,
    revision = 0,
    owner = 'teacher-a';
  const env = {
    permission: 'granted',
    token: async () => 'device-token',
    save: async () => {},
    register: async () => ({ active: true }),
    unsubscribe: async () => true,
  };
  const Notification = {
    get permission() {
      return env.permission;
    },
    requestPermission() {
      permissions++;
      return Promise.resolve(env.permission);
    },
  };
  const worker = {
    getRegistration: async () => ({
      pushManager: { getSubscription: async () => ({ unsubscribe: () => env.unsubscribe() }) },
    }),
    register: async (...args) => {
      calls.push(['worker', ...args]);
      return env.register();
    },
    addEventListener: (name, cb) => listeners.set(name, cb),
    removeEventListener: (name) => listeners.delete(name),
  };
  const storage = {
    getItem: (k) => values.get(k) ?? null,
    setItem: (k, v) => values.set(k, v),
    removeItem: (k) => values.delete(k),
  };
  const exports = {};
  vm.runInNewContext(pushSource, {
    exports,
    process: {
      env: {
        EXPO_PUBLIC_FIREBASE_API_KEY: 'public',
        EXPO_PUBLIC_FIREBASE_APP_ID: 'public',
        EXPO_PUBLIC_FIREBASE_PROJECT_ID: 'public',
        EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: 'public',
        EXPO_PUBLIC_FIREBASE_VAPID_KEY: 'public',
      },
    },
    window: {
      Notification,
      addEventListener: (name, cb) => dom.set('window:' + name, cb),
      removeEventListener: (name) => dom.delete('window:' + name),
      dispatchEvent: (event) => dom.get('window:' + event.type)?.(),
      PushManager: {},
      isSecureContext: true,
      location: { origin: 'https://sudam.app' },
      matchMedia: () => ({ matches: false }),
    },
    Notification,
    Event,
    document: {
      addEventListener: (name, cb) => dom.set('document:' + name, cb),
      removeEventListener: (name) => dom.delete('document:' + name),
    },
    localStorage: storage,
    navigator: {
      serviceWorker: worker,
      permissions: {
        query: async () => ({
          addEventListener: (name, cb) => dom.set('permission:' + name, cb),
          removeEventListener: (name) => dom.delete('permission:' + name),
        }),
      },
      userAgent: 'Chrome',
      platform: 'MacIntel',
      maxTouchPoints: 0,
    },
    URL,
    setTimeout,
    clearTimeout,
    require: (name) => {
      if (name.includes('pushEnvironment')) return { teacherPushEnvironmentMessage };
      if (name.includes('pushTokens'))
        return {
          updatePushToken: async (token, enabled) => {
            calls.push(['token', token, enabled]);
            await env.save(token, enabled);
          },
        };
      if (name.includes('/session'))
        return {
          sessionIdentity: () => owner,
          sessionRevision: () => revision,
          subscribeSession: (cb) => {
            changes.add(cb);
            return () => changes.delete(cb);
          },
        };
      if (name.includes('message.js')) return { parsePushMessage };
      if (name === 'firebase/app') return { getApps: () => [], initializeApp: () => ({}) };
      if (name === 'firebase/messaging')
        return {
          isSupported: async () => true,
          getMessaging: () => ({}),
          getToken: () => env.token(),
        };
      throw new Error(name);
    },
  });
  return {
    api: exports,
    dom,
    values,
    calls,
    env,
    listeners,
    permissions: () => permissions,
    owner(next) {
      owner = next;
      revision++;
      changes.forEach((cb) => cb());
    },
  };
}
test('알림 허용은 클릭 중 즉시 시작하고 중복 클릭은 같은 요청을 공유한다', async () => {
  const r = pushRuntime();
  const first = r.api.enableTeacherPush(),
    second = r.api.enableTeacherPush();
  assert.equal(first, second);
  assert.equal(r.permissions(), 1);
  await first;
  assert.equal(r.calls.filter((v) => v[0] === 'token').length, 1);
  assert.equal(r.values.get('sudam.teacher-push.teacher-a'), 'device-token');
  assert.equal(r.calls.find((v) => v[0] === 'worker')[2].type, 'module');
  await r.api.disableTeacherPush();
  assert.equal(r.values.size, 0);
  assert.equal(r.calls.filter((v) => v[0] === 'token' && v[2] === false).length, 1);
});
test('권한 거부·등록 실패는 켜짐으로 저장하지 않고 재시도할 수 있다', async () => {
  const r = pushRuntime();
  r.env.permission = 'denied';
  await assert.rejects(r.api.enableTeacherPush(), /권한/);
  assert.equal(r.values.size, 0);
  assert.equal(r.calls.length, 0);
  r.env.permission = 'granted';
  r.env.save = async () => {
    throw new Error('저장 실패');
  };
  await assert.rejects(r.api.enableTeacherPush(), /저장 실패/);
  assert.equal(r.values.size, 0);
  r.env.save = async () => {};
  await r.api.enableTeacherPush();
  assert.equal(r.values.size, 1);
});
test('권한 대기 중 계정이 바뀌면 이전 토큰을 등록하지 않는다', async () => {
  const r = pushRuntime();
  let finish;
  r.env.token = () => new Promise((resolve) => (finish = resolve));
  const request = r.api.enableTeacherPush();
  while (!finish) await new Promise((resolve) => setImmediate(resolve));
  r.owner('teacher-b');
  finish('old-token');
  await assert.rejects(request, /계정이 변경/);
  assert.equal(r.values.size, 0);
  assert.equal(r.calls.filter((v) => v[0] === 'token').length, 0);
});
test('등록된 기기의 worker 메시지만 배너에 전달하고 로그아웃 후에는 무시한다', async () => {
  const r = pushRuntime(),
    received = [];
  r.values.set('sudam.teacher-push.teacher-a', 'device-token');
  const stop = r.api.subscribeTeacherPush((message) => received.push(message));
  assert.equal(r.permissions(), 0);
  const message = {
    origin: 'https://sudam.app',
    data: {
      type: 'sudam.teacher-push',
      message: { title: '수담', body: '실제 알림', url: '/income' },
    },
    source: { scriptURL: 'https://sudam.app/teacher-push/sw.js' },
    ports: [{ postMessage: (reply) => assert.equal(reply.handled, true) }],
  };
  r.listeners.get('message')({
    ...message,
    source: { scriptURL: 'https://elsewhere.test/teacher-push/sw.js' },
  });
  assert.doesNotThrow(() =>
    r.listeners.get('message')({
      ...message,
      origin: 'https://elsewhere.test',
      source: {
        get scriptURL() {
          throw new Error('외부 창');
        },
      },
    }),
  );
  assert.equal(received.length, 0);
  r.listeners.get('message')(message);
  assert.equal(received.length, 1);
  assert.equal(received[0].url, '/income');
  r.owner(null);
  r.listeners.get('message')(message);
  assert.equal(received.length, 1);
  stop();
  assert.equal(r.listeners.size, 0);
});
const sdkSource = compile(
  await readFile(new URL('../src/utils/kakaoShare.web.ts', import.meta.url), 'utf8'),
);
function sdkRuntime() {
  const scripts = [],
    timers = new Map();
  let sequence = 0;
  const window = {},
    exports = {};
  vm.runInNewContext(sdkSource, {
    window,
    exports,
    process: {
      env: {
        EXPO_PUBLIC_KAKAO_JAVASCRIPT_KEY: 'public-key',
        EXPO_PUBLIC_SHARE_ORIGIN: 'https://sudam.app',
      },
    },
    require: () => ({ shareMessage }),
    setTimeout: (cb) => {
      timers.set(++sequence, cb);
      return sequence;
    },
    clearTimeout: (id) => timers.delete(id),
    document: {
      createElement: () => ({
        remove() {
          this.removed = true;
        },
      }),
      head: { appendChild: (script) => scripts.push(script) },
    },
  });
  return { api: exports, window, scripts, timers };
}
test('카카오 공유 로딩 지연은 종료·정리하고 새 요청으로 재시도한다', async () => {
  const r = sdkRuntime();
  const first = r.api.prepareKakaoShare();
  assert.equal(first, r.api.prepareKakaoShare());
  assert.equal(r.scripts.length, 1);
  const rejected = assert.rejects(first, /지연/);
  [...r.timers.values()][0]();
  await rejected;
  assert.equal(r.scripts[0].removed, true);
  assert.equal(r.scripts[0].onload, null);
  const retry = r.api.prepareKakaoShare();
  let initialized = 0;
  r.window.Kakao = {
    isInitialized: () => false,
    init: () => initialized++,
    Share: { sendDefault() {} },
  };
  r.scripts[1].onload();
  await retry;
  assert.equal(initialized, 1);
  assert.equal(r.timers.size, 0);
});
test('SDK 로딩 오류 뒤에도 재시도하며 공유 창 호출만으로 발송 확인을 만들지 않는다', async () => {
  const r = sdkRuntime();
  const first = r.api.prepareKakaoShare();
  const rejected = assert.rejects(first, /불러오지/);
  r.scripts[0].onerror();
  await rejected;
  let sent;
  r.window.Kakao = {
    isInitialized: () => true,
    init() {},
    Share: { sendDefault: (v) => (sent = v) },
  };
  await r.api.prepareKakaoShare();
  r.api.openKakaoShare(
    {
      shareId: 9,
      url: 'https://sudam.app/l/token/reports/5',
      title: '리포트',
      description: '서버 본문',
      buttonTitle: '리포트 보기',
    },
    'SETTLEMENT_REPORT',
  );
  assert.equal(sent.content.link.mobileWebUrl, 'https://sudam.app/l/token/reports/5');
  assert.deepEqual(sent.serverCallbackArgs, { shareId: '9' });
});

test('로그아웃 전 토큰 해제 실패에도 기기 구독과 저장 토큰을 정리한다', async () => {
  const r = pushRuntime();
  r.values.set('sudam.teacher-push.teacher-a', 'device-token');
  r.env.save = async () => {
    throw new Error('서버 해제 실패');
  };
  let unsubscribed = 0;
  r.env.unsubscribe = async () => {
    unsubscribed++;
    return true;
  };
  await assert.rejects(r.api.releaseTeacherPush(), /서버 해제 실패/);
  assert.equal(r.values.size, 0);
  assert.equal(unsubscribed, 1);
  assert.equal(r.calls.filter((v) => v[0] === 'token' && v[2] === false).length, 1);
});

test('앱 복귀·권한 변경·알림 설정 완료를 표시 상태에 알리고 구독을 정리한다', async () => {
  const r = pushRuntime();
  let changed = 0;
  const stop = r.api.subscribeTeacherPushState(() => changed++);
  await new Promise((resolve) => setImmediate(resolve));
  r.dom.get('window:focus')();
  r.dom.get('permission:change')();
  assert.equal(changed, 2);
  await r.api.enableTeacherPush();
  assert.equal(changed, 3);
  r.env.permission = 'denied';
  assert.equal(r.api.isTeacherPushEnabled(), false);
  stop();
  assert.equal(r.dom.size, 0);
});
