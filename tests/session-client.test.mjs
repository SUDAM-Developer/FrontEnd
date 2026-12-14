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
