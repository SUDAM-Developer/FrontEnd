import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';
const url = (source) =>
  `data:text/javascript;base64,${Buffer.from(ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText).toString('base64')}`;
async function client() {
  const session = url(
    (await readFile(new URL('../src/apis/session.ts', import.meta.url), 'utf8')) +
      `\n// ${Math.random()}`,
  );
  let source = await readFile(new URL('../src/apis/client.ts', import.meta.url), 'utf8');
  source = source
    .replace("'./session'", JSON.stringify(session))
    .replace("import { API_URL } from '@/config/api';", "const API_URL = 'https://example.test';");
  return import(url(source));
}
const token = (sub, n = 1) =>
  `header.${Buffer.from(JSON.stringify({ sub, n })).toString('base64url')}.signature`;
const response = (result, status = 200) =>
  new Response(JSON.stringify({ isSuccess: status === 200, result }), { status });
test('같은 계정 토큰 갱신은 원래 요청을 재시도한다', async () => {
  const api = await client();
  api.setAccessToken(token('teacher-a'));
  const calls = [];
  const original = globalThis.fetch;
  globalThis.fetch = async (path, options) => {
    calls.push({ path, options });
    return path.endsWith('/reissue')
      ? response({ accessToken: token('teacher-a', 2) })
      : calls.length === 1
        ? response(null, 401)
        : response({ saved: true });
  };
  try {
    assert.deepEqual(await api.request('/records', { method: 'POST' }), { saved: true });
    assert.equal(calls.length, 3);
  } finally {
    globalThis.fetch = original;
  }
});
test('재발급된 토큰이 다른 계정이면 학생·계좌 요청을 다시 보내지 않는다', async () => {
  const api = await client();
  api.setAccessToken(token('teacher-a'));
  const calls = [];
  const original = globalThis.fetch;
  globalThis.fetch = async (path) => {
    calls.push(path);
    return path.endsWith('/reissue')
      ? response({ accessToken: token('teacher-b') })
      : response(null, 401);
  };
  try {
    await assert.rejects(api.request('/records', { method: 'POST' }), /계정이 변경/);
    assert.equal(calls.length, 2);
  } finally {
    globalThis.fetch = original;
  }
});
test('조회 도중 계정이 바뀌면 늦은 계좌 응답을 버린다', async () => {
  const api = await client();
  api.setAccessToken(token('teacher-a'));
  const original = globalThis.fetch;
  let finish;
  globalThis.fetch = () =>
    new Promise((resolve) => {
      finish = resolve;
    });
  try {
    const request = api.request('/last-account');
    api.setAccessToken(token('teacher-b'));
    finish(response({ account: 'old' }));
    await assert.rejects(request, /계정이 변경/);
  } finally {
    globalThis.fetch = original;
  }
});
test('로그아웃 후 도착한 재발급 응답은 로그인 상태를 복원하지 않는다', async () => {
  const api = await client();
  api.setAccessToken(token('teacher-a'));
  const original = globalThis.fetch;
  let finish;
  globalThis.fetch = () =>
    new Promise((resolve) => {
      finish = resolve;
    });
  try {
    const request = api.reissueAccessToken();
    api.setAccessToken(null);
    finish(response({ accessToken: token('teacher-a', 2) }));
    await assert.rejects(request, /로그인 상태가 변경/);
    assert.equal(api.hasAccessToken(), false);
  } finally {
    globalThis.fetch = original;
  }
});

test('익명 세션을 반복해서 비워도 화면을 재생성하는 세션 알림은 한 번만 발생한다', async () => {
  const session = await import(
    url(
      (await readFile(new URL('../src/apis/session.ts', import.meta.url), 'utf8')) +
        `\n// anonymous ${Math.random()}`,
    )
  );
  let notifications = 0;
  session.subscribeSession(() => notifications++);
  session.updateSession(null);
  const revision = session.sessionRevision();
  session.updateSession(null);
  session.updateSession(null);
  assert.equal(session.sessionRevision(), revision);
  assert.equal(notifications, 1);
});
test('비로그인 재발급 실패 후 보호 API는 추가 네트워크 요청 없이 로그인 필요로 종료한다', async () => {
  const api = await client();
  const original = globalThis.fetch;
  const calls = [];
  let notifications = 0;
  api.subscribeAuthentication(() => notifications++);
  globalThis.fetch = async (path) => {
    calls.push(path);
    return response(null, 401);
  };
  try {
    await assert.rejects(api.request('/tutoring-drafts/current'));
    assert.equal(api.requiresLogin(), true);
    assert.equal(calls.filter((p) => p.endsWith('/reissue')).length, 1);
    const count = calls.length;
    for (let i = 0; i < 5; i++)
      await assert.rejects(api.request('/tutoring-drafts/current'), /로그인이 만료/);
    assert.equal(calls.length, count);
    api.setAccessToken(null);
    api.setAccessToken(null);
    assert.equal(notifications, 1);
  } finally {
    globalThis.fetch = original;
  }
});
test('동시에 만료된 요청은 재발급 한 번을 공유하고 실패 후 다시 갱신하지 않는다', async () => {
  const api = await client();
  const original = globalThis.fetch;
  let refreshes = 0,
    finish;
  globalThis.fetch = async (path) =>
    path.endsWith('/reissue')
      ? (refreshes++, await new Promise((resolve) => (finish = resolve)))
      : response(null, 401);
  try {
    const requests = Promise.allSettled([
      api.request('/one'),
      api.request('/two'),
      api.request('/three'),
    ]);
    await new Promise((resolve) => setTimeout(resolve, 0));
    finish(response(null, 401));
    const results = await requests;
    assert.ok(results.every((r) => r.status === 'rejected'));
    assert.equal(refreshes, 1);
    assert.equal(api.requiresLogin(), true);
  } finally {
    globalThis.fetch = original;
  }
});
test('유효 토큰 재발급 후에도 401이면 만료 처리하고 다음 요청을 중단한다', async () => {
  const api = await client();
  api.setAccessToken(token('teacher-a'));
  const original = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async (path) => {
    calls++;
    return path.endsWith('/reissue')
      ? response({ accessToken: token('teacher-a', 2) })
      : response(null, 401);
  };
  try {
    await assert.rejects(api.request('/student'));
    assert.equal(calls, 3);
    assert.equal(api.requiresLogin(), true);
    assert.equal(api.hasAccessToken(), false);
    await assert.rejects(api.request('/student'));
    assert.equal(calls, 3);
  } finally {
    globalThis.fetch = original;
  }
});
test('네트워크·서버 오류와 일반 403을 세션 만료로 처리하지 않는다', async () => {
  const api = await client();
  api.setAccessToken(token('teacher-a'));
  const original = globalThis.fetch;
  try {
    globalThis.fetch = async (path) => response(null, path.endsWith('/reissue') ? 503 : 401);
    await assert.rejects(api.request('/student'));
    assert.equal(api.requiresLogin(), false);
    assert.equal(api.hasAccessToken(), true);
    globalThis.fetch = async () => response(null, 403);
    await assert.rejects(api.request('/student'));
    assert.equal(api.requiresLogin(), false);
  } finally {
    globalThis.fetch = original;
  }
});
test('학부모 공개 요청은 로그인 필요 상태에서도 인증·재발급 없이 접근한다', async () => {
  const api = await client();
  api.setAccessToken(null);
  const original = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (path, options) => {
    calls.push({ path, options });
    return response(null, 401);
  };
  try {
    await assert.rejects(api.request('/links/public', { auth: false, credentials: 'omit' }));
    assert.equal(calls.length, 1);
    assert.equal(calls[0].options.credentials, 'omit');
    assert.equal(calls[0].options.headers.Authorization, undefined);
    assert.equal(api.requiresLogin(), true);
  } finally {
    globalThis.fetch = original;
  }
});
test('로그인 완료의 명시적 재발급은 만료 상태를 해제할 수 있다', async () => {
  const api = await client();
  api.setAccessToken(null);
  const original = globalThis.fetch;
  globalThis.fetch = async () => response({ accessToken: token('teacher-a') });
  try {
    await api.reissueAccessToken();
    assert.equal(api.requiresLogin(), false);
    assert.equal(api.hasAccessToken(), true);
  } finally {
    globalThis.fetch = original;
  }
});
