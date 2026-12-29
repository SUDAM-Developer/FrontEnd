import test from 'node:test';
import assert from 'node:assert/strict';
import { prepareShareImage } from '../src/features/sharing/prepareImage.ts';
test('공유 이미지는 인증·쿠키 없이 HEAD로 확인하고 HTML 응답은 허용하지 않는다', async () => {
  const original = globalThis.fetch;
  let options;
  globalThis.fetch = async (_url, o) => {
    options = o;
    return new Response(null, { headers: { 'content-type': 'image/png' } });
  };
  try {
    await prepareShareImage('https://local.test/image.png', new AbortController().signal);
    assert.equal(options.method, 'HEAD');
    assert.equal(options.credentials, 'omit');
    globalThis.fetch = async () =>
      new Response('<html/>', { headers: { 'content-type': 'text/html' } });
    await assert.rejects(
      prepareShareImage('https://local.test/image.png', new AbortController().signal),
      /공유 이미지/,
    );
  } finally {
    globalThis.fetch = original;
  }
});
test('공유 이미지 대기와 연결 단절은 종료해 재시도할 수 있다', async () => {
  const original = globalThis.fetch;
  globalThis.fetch = async (_url, o) =>
    new Promise((_, reject) =>
      o.signal.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')), {
        once: true,
      }),
    );
  try {
    await assert.rejects(
      prepareShareImage('https://local.test/image.png', new AbortController().signal, 5),
      /네트워크/,
    );
    globalThis.fetch = async () => {
      throw new TypeError('Failed to fetch');
    };
    await assert.rejects(
      prepareShareImage('https://local.test/image.png', new AbortController().signal),
      /네트워크/,
    );
    globalThis.fetch = async () => new Response(null, { headers: { 'content-type': 'image/png' } });
    await prepareShareImage('https://local.test/image.png', new AbortController().signal);
  } finally {
    globalThis.fetch = original;
  }
});
test('공유 이미지 확인의 사용자 취소도 진행 중 요청을 중단한다', async () => {
  const original = globalThis.fetch;
  globalThis.fetch = async (_url, o) =>
    new Promise((_, reject) =>
      o.signal.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')), {
        once: true,
      }),
    );
  try {
    const controller = new AbortController();
    const pending = prepareShareImage('https://local.test/image.png', controller.signal);
    controller.abort();
    await assert.rejects(pending, (e) => e.name === 'AbortError');
  } finally {
    globalThis.fetch = original;
  }
});
