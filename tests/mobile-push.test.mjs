import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { parsePushMessage } from '../public/teacher-push/message.js';
const origin = 'https://sudam.app';
const payload = (body = '학생 수업이 끝났어요', url) => ({
  notification: { title: '수담', body },
  ...(url ? { data: { url } } : {}),
});
test('푸시 네 종류의 서버 본문을 유지하고 주소 없는 알림의 이동을 추측하지 않는다', () => {
  for (const body of [
    '학생 수업이 끝났어요',
    '학부모님이 [입금했어요]를 눌렀어요',
    '학부모님이 보강을 골랐어요',
    '입금이 확인됐어요',
  ]) {
    const parsed = parsePushMessage(payload(body), origin);
    assert.equal(parsed.body, body);
    assert.equal(parsed.url, '/home');
  }
  for (const value of [null, {}, { notification: { body: 5 } }, payload(' ')])
    assert.equal(parsePushMessage(value, origin), null);
});
test('알림 이동은 명시한 같은 사이트 화면만 허용한다', () => {
  for (const path of ['/income', '/schedule', '/student/12', '/report/9', '/payment/status/4'])
    assert.equal(parsePushMessage(payload('본문', origin + path), origin).url, path);
  for (const path of [
    'https://elsewhere.test/income',
    'javascript:alert(1)',
    '//elsewhere.test/home',
    'https://user:pw@sudam.app/home',
    '/login',
    '/l/private-token',
    '/income?token=x',
    '/home#x',
    '/student/0',
  ])
    assert.equal(parsePushMessage(payload('본문', path), origin).url, '/home');
});
const workerSource = (
  await readFile(new URL('../public/teacher-push/sw.js', import.meta.url), 'utf8')
).replace("import { parsePushMessage } from './message.js';", '');
function worker(active = false, ack = true) {
  const handlers = {},
    shown = [],
    opened = [],
    posted = [],
    navigated = [],
    focused = [];
  const client = {
    url: origin + '/reports',
    visibilityState: active ? 'visible' : 'hidden',
    focused: active,
    postMessage(message, ports) {
      posted.push(message);
      if (ack) ports[0].postMessage({ handled: true });
    },
    async navigate(url) {
      navigated.push(url);
      return this;
    },
    async focus() {
      focused.push(true);
      return this;
    },
  };
  class Channel {
    constructor() {
      this.port1 = { close() {}, onmessage: null };
      this.port2 = { postMessage: (data) => this.port1.onmessage?.({ data }) };
    }
  }
  const self = {
    location: { origin },
    addEventListener: (name, cb) => (handlers[name] = cb),
    skipWaiting: async () => {},
    clients: { matchAll: async () => [client], openWindow: async (url) => opened.push(url) },
    registration: { showNotification: async (t, o) => shown.push({ title: t, ...o }) },
  };
  vm.runInNewContext(workerSource, {
    self,
    URL,
    parsePushMessage,
    MessageChannel: Channel,
    setTimeout: (cb) => setTimeout(cb, 5),
    clearTimeout,
  });
  const trigger = async (name, event) => {
    let result;
    handlers[name]({ ...event, waitUntil: (p) => (result = p) });
    await result;
  };
  return { shown, opened, posted, navigated, focused, client, trigger };
}
test('백그라운드는 실제 알림 내용·이동 정보를 표시하고 잘못된 본문은 무시한다', async () => {
  const w = worker();
  await w.trigger('push', {
    data: { json: () => ({ ...payload('입금 확인 요청', '/income'), fcmMessageId: 'id-1' }) },
  });
  assert.equal(w.shown[0].body, '입금 확인 요청');
  assert.equal(w.shown[0].data.url, '/income');
  assert.equal(w.shown[0].tag, 'id-1');
  await w.trigger('push', {
    data: {
      json: () => {
        throw new Error('JSON');
      },
    },
  });
  assert.equal(w.shown.length, 1);
});
test('포그라운드는 앱 배너로 전달하고 수신 확인이 없으면 OS 알림으로 보완한다', async () => {
  for (const ack of [true, false]) {
    const w = worker(true, ack);
    await w.trigger('push', { data: { json: () => payload() } });
    assert.equal(w.posted.length, 1);
    assert.equal(w.shown.length, ack ? 0 : 1);
  }
});
test('알림 클릭은 기존 창을 재사용하고 외부 주소는 홈으로 제한한다', async () => {
  const w = worker();
  let closed = false;
  await w.trigger('notificationclick', {
    notification: { close: () => (closed = true), data: { url: '/income' } },
  });
  assert.ok(closed);
  assert.deepEqual(w.navigated, [origin + '/income']);
  assert.equal(w.focused.length, 1);
  assert.equal(w.opened.length, 0);
  w.client.navigate = async () => {
    throw new Error('이동 실패');
  };
  await w.trigger('notificationclick', {
    notification: { close() {}, data: { url: 'https://elsewhere.test' } },
  });
  assert.deepEqual(w.opened, [origin + '/home']);
});
test('홈 화면 설치 아이콘은 선언한 실제 크기로 제공한다', async () => {
  const manifest = JSON.parse(
    await readFile(new URL('../public/manifest.webmanifest', import.meta.url), 'utf8'),
  );
  for (const size of [192, 512]) {
    const icon = manifest.icons.find((i) => i.sizes === `${size}x${size}`);
    assert.ok(icon);
    const png = await readFile(new URL('../public' + icon.src, import.meta.url));
    assert.equal(png.readUInt32BE(16), size);
    assert.equal(png.readUInt32BE(20), size);
  }
  assert.equal(manifest.start_url, '/');
  assert.equal(manifest.scope, '/');
});
