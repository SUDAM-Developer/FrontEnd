import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';
const url = (s) =>
  `data:text/javascript;base64,${Buffer.from(ts.transpileModule(s, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText).toString('base64')}`;
const client = url(
  'export class ApiError extends Error {constructor(status,code){super("API 오류");this.status=status;this.code=code;}};export const request=(path,options)=>globalThis.__publicReportRequest(path,options);',
);
const api = await import(
  url(
    (await readFile(new URL('../src/apis/parentReport.ts', import.meta.url), 'utf8')).replace(
      "'./client'",
      JSON.stringify(client),
    ),
  )
);
const { ApiError } = await import(client);
const fixture = () => ({
  report: {
    reportId: 9,
    status: 'SENT',
    stats: { completedCount: 8, targetCount: 8, canceledCount: 0, homeworkRate: 80 },
    period: { startDate: '2026-12-01', endDate: '2026-12-20' },
    progress: [],
  },
  teacherName: '테스트선생님',
  comment: '공개 코멘트',
  invoice: { invoiceId: 41, amount: 360000, unitPrice: 45000, settlementSessionCnt: 8 },
});
test('학부모 리포트는 인증·쿠키 없이 조회하고 잘못된 ID는 요청하지 않는다', async () => {
  const calls = [];
  globalThis.__publicReportRequest = async (path, options) => {
    calls.push({ path, options });
    return fixture();
  };
  try {
    const signal = new AbortController().signal;
    const result = await api.getParentReport('token/value', '9', signal);
    assert.equal(result.invoice.amount, 360000);
    assert.equal(calls[0].path, '/api/v1/links/token%2Fvalue/reports/9');
    assert.deepEqual(calls[0].options, { auth: false, credentials: 'omit', signal });
    for (const id of ['0', '9007199254740992'])
      await assert.rejects(api.getParentReport('token', id, signal));
    assert.equal(calls.length, 1);
  } finally {
    delete globalThis.__publicReportRequest;
  }
});
test('만료·권한 거부·폐기 리포트는 새 링크 안내를 반환하고 재시도 루프를 만들지 않는다', async () => {
  let calls = 0;
  globalThis.__publicReportRequest = async () => {
    calls++;
    throw new ApiError(403, 'PARTICIPANT404_1');
  };
  try {
    await assert.rejects(api.getParentReport('old', '9', new AbortController().signal), /새 링크/);
    assert.equal(calls, 1);
  } finally {
    delete globalThis.__publicReportRequest;
  }
});
test('다른 리포트·유효하지 않은 청구 ID·음수 금액을 공개 화면에 표시하지 않는다', async () => {
  let v = fixture();
  globalThis.__publicReportRequest = async () => v;
  try {
    v = { ...fixture(), invoice: { ...fixture().invoice, invoiceId: 0 } };
    await assert.rejects(api.getParentReport('token', '9', new AbortController().signal));
    v = { ...fixture(), invoice: { ...fixture().invoice, amount: -1 } };
    await assert.rejects(api.getParentReport('token', '9', new AbortController().signal));
    v = { ...fixture(), report: { ...fixture().report, reportId: 10 } };
    await assert.rejects(api.getParentReport('token', '9', new AbortController().signal));
  } finally {
    delete globalThis.__publicReportRequest;
  }
});
