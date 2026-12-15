import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';
const url = (s) =>
  `data:text/javascript;base64,${Buffer.from(ts.transpileModule(s, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText).toString('base64')}`;
const calls = [];
const clientUrl = url(
  'export const request=(path,options)=>globalThis.__shareRequest(path,options);',
);
const reportSource = (
  await readFile(new URL('../src/apis/reports.ts', import.meta.url), 'utf8')
).replace("'./client'", JSON.stringify(clientUrl));
const reportUrl = url(reportSource);
const source = (await readFile(new URL('../src/apis/shares.ts', import.meta.url), 'utf8'))
  .replace("'./client'", JSON.stringify(clientUrl))
  .replace("'./reports'", JSON.stringify(reportUrl))
  .replace(
    "'./timeChanges'",
    JSON.stringify(
      url(
        'export const applyTimeChange=(id,signal)=>globalThis.__shareRequest(`/api/v1/time-changes/${id}/apply`,{method:"POST",signal});',
      ),
    ),
  );
const api = await import(url(source));
test('초대는 sourceId 없이, 첫 교육비는 실제 invoiceId로 공유를 생성한다', async () => {
  globalThis.__shareRequest = async (path, options) => {
    calls.push({ path, options });
    return { shareId: 501, status: 'SENT' };
  };
  try {
    const signal = new AbortController().signal;
    await api.createShare('INVITE', undefined, 11, signal);
    await api.createShare('FIRST_INVOICE', 4, 11, signal);
    assert.deepEqual(calls[0].options.body, { kind: 'INVITE', participantId: 11 });
    assert.deepEqual(calls[1].options.body, {
      kind: 'FIRST_INVOICE',
      participantId: 11,
      sourceId: 4,
    });
  } finally {
    delete globalThis.__shareRequest;
    calls.length = 0;
  }
});
test('종류별 보냈어요 확인은 공유 기록·리포트·교육비 전용 경로를 구분한다', async () => {
  globalThis.__shareRequest = async (path, options) => {
    calls.push({ path, options });
    return { shareId: 501, status: 'SENT' };
  };
  try {
    const signal = new AbortController().signal;
    for (const kind of [
      'INVITE',
      'INVITE_RESEND',
      'FIRST_INVOICE',
      'MAKEUP',
      'LESSON_UPDATE',
      'HOMEWORK',
    ])
      await api.confirmShareDelivery(kind, 501, 4, signal);
    await api.confirmShareDelivery('SETTLEMENT_REPORT', 501, 9, signal);
    await api.confirmShareDelivery('PAYMENT_RESEND', 501, 4, signal);
    assert.deepEqual(
      calls.map((v) => v.path),
      [
        ...Array(6).fill('/api/v1/shares/501/sent'),
        '/api/v1/reports/9/send',
        '/api/v1/invoices/4/renotifications',
      ],
    );
    for (const { options } of calls) {
      assert.equal(options.method, 'POST');
      assert.equal(options.signal, signal);
    }
    await assert.rejects(api.confirmShareDelivery('PAYMENT_RESEND', 501, undefined));
    assert.equal(calls.length, 8);
  } finally {
    delete globalThis.__shareRequest;
    calls.length = 0;
  }
});
test('홈의 발송 확인 전 건수는 첫 페이지 길이가 아닌 서버 totalCount다', async () => {
  globalThis.__shareRequest = async (path, options) => {
    calls.push({ path, options });
    return { items: [], totalCount: 27 };
  };
  try {
    assert.equal(await api.getUnconfirmedShareCount(), 27);
    assert.equal(calls[0].path, '/api/v1/shares?tab=NOT_SENT&page=0&size=1');
  } finally {
    delete globalThis.__shareRequest;
    calls.length = 0;
  }
});

test('시간 변경 보냈어요는 일반 공유 발송 확인 대신 시간 반영 API를 호출한다', async () => {
  const timeCalls = [];
  globalThis.__shareRequest = async (path, options) => {
    timeCalls.push({ path, options });
    return { status: 'APPLIED' };
  };
  await api.confirmShareDelivery('TIME_CHANGE', 501, 72, new AbortController().signal);
  assert.deepEqual(
    timeCalls.map((v) => v.path),
    ['/api/v1/time-changes/72/apply'],
  );
});
