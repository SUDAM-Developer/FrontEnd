import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';

// 실제 API 함수의 HTTP 경계만 대체하여 서버 데이터를 변경하지 않고 계약을 검사합니다.
const calls = [];
const client = `export class ApiError extends Error {};
export async function request(url, options) { return globalThis.__parentMakeupRequest(url, options); }`;
const clientUrl = `data:text/javascript;base64,${Buffer.from(client).toString('base64')}`;
const modelUrl = new URL('../src/features/parent-links/makeupModel.ts', import.meta.url).href;
let source = await readFile(new URL('../src/apis/parentMakeup.ts', import.meta.url), 'utf8');
source = source.replace("'./client'", JSON.stringify(clientUrl));
source = source.replaceAll("'@/features/parent-links/makeupModel'", JSON.stringify(modelUrl));
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText;
const api = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`);

test('보강 조회와 두 종류 답변은 각각 명세 경로·본문·공개 접근 설정을 사용한다', async () => {
  globalThis.__parentMakeupRequest = async (url, options) => {
    calls.push({ url, options });
    return {
      canceledDate: '2026-10-02',
      status:
        options.method === 'PUT'
          ? options.body.choice === 'CANDIDATE'
            ? 'SELECTED'
            : 'OTHER_DATE_REQUESTED'
          : 'SENT',
      candidates: [{ index: 2, date: '2026-10-26', startTime: '14:00', isExpired: false }],
    };
  };
  try {
    const signal = new AbortController().signal;
    await api.getParentMakeup('token/value', '12', signal);
    await api.answerParentMakeup(
      'token/value',
      '12',
      { choice: 'CANDIDATE', candidateIndex: 2 },
      signal,
    );
    await api.answerParentMakeup('token/value', '12', { choice: 'OTHER_DATE' }, signal);
    const base = '/api/v1/links/token%2Fvalue/makeup-requests/12';
    assert.equal(calls[0].url, base);
    for (const call of calls.slice(1)) {
      assert.equal(call.url, `${base}/answer`);
      assert.equal(call.options.method, 'PUT');
    }
    assert.deepEqual(calls[1].options.body, { choice: 'CANDIDATE', candidateIndex: 2 });
    assert.deepEqual(calls[2].options.body, { choice: 'OTHER_DATE' });
    for (const { options } of calls) {
      assert.equal(options.auth, false);
      assert.equal(options.credentials, 'omit');
      assert.equal(options.signal, signal);
    }
  } finally {
    delete globalThis.__parentMakeupRequest;
  }
});
