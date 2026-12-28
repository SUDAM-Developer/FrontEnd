import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';
import {
  parseParentTutoring,
  parseParentInvoice,
  mayRequestConfirmation,
} from '../src/features/parent-links/publicModel.ts';
const tutoring = () => ({
  tutoringStatus: 'ACTIVE',
  header: { teacherName: '서버선생님', subjects: '수학', studentName: '서버학생' },
  plan: null,
  info: {
    schedules: [{ dayOfWeek: 2, startTime: '18:00:00', endTime: '19:30:00' }],
    textbooks: [{ name: '서버교재' }],
    settlementSessionCount: 8,
    paymentTiming: 'PREPAID',
  },
  upcoming: [{ type: 'REGULAR', date: '2026-12-22', startTime: '18:00:00' }],
  homeworkConsent: { visible: true, agreed: false },
});
const invoice = () => ({
  invoiceId: 4,
  invoiceName: '첫 8회차',
  studentName: '서버학생',
  teacherName: '서버선생님',
  amount: 375000,
  paymentTiming: 'PREPAID',
  settlementSessionCount: 8,
  adjustmentReason: null,
  status: 'PARTIAL',
  paidAmount: 100000,
  balance: 275000,
  confirmRequestedAt: null,
  account: { bankName: '서버은행', accountNumber: '123456789012', accountHolder: '서버예금주' },
});
test('학부모 안내는 DTO 필드만 표시하고 금액·계좌·연락처·임의 계획을 추가하지 않는다', () => {
  const result = parseParentTutoring({
    ...tutoring(),
    accountNumber: '노출금지',
    plan: null,
  });
  assert.equal(result.header.teacherName, '서버선생님');
  assert.deepEqual(result.info.textbooks, [{ name: '서버교재' }]);
  assert.equal(result.upcoming[0].date, '2026-12-22');
  assert.equal(result.plan, null);
  assert.throws(() => parseParentTutoring({ ...tutoring(), plan: { text: '미확정' } }));
  assert.equal('accountNumber' in result, false);
  assert.throws(() =>
    parseParentTutoring({
      ...tutoring(),
      info: {
        ...tutoring().info,
        schedules: [{ dayOfWeek: 8, startTime: '18:00', endTime: '19:00' }],
      },
    }),
  );
});
test('교육비는 서버 잔액·전체 계좌를 보존하고 요청 가능 상태만 허용한다', () => {
  const result = parseParentInvoice(invoice(), '4');
  assert.equal(result.balance, 275000);
  assert.equal(result.account.accountNumber, '123456789012');
  assert.equal(mayRequestConfirmation(result), true);
  for (const status of ['CONFIRM_REQUESTED', 'PAID', 'CANCELED'])
    assert.equal(mayRequestConfirmation({ ...result, status }), false);
  assert.throws(() => parseParentInvoice(invoice(), '5'));
  assert.throws(() =>
    parseParentInvoice(
      { ...invoice(), account: { ...invoice().account, accountNumber: '****1234' } },
      '4',
    ),
  );
});
const calls = [];
const url = (s) =>
  `data:text/javascript;base64,${Buffer.from(ts.transpileModule(s, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText).toString('base64')}`;
const clientUrl = url(
  'export class ApiError extends Error {}; export const request=(path,options)=>globalThis.__publicRequest(path,options);',
);
const source = (await readFile(new URL('../src/apis/parentTutoring.ts', import.meta.url), 'utf8'))
  .replace("'./client'", JSON.stringify(clientUrl))
  .replace(
    "'@/features/parent-links/publicModel'",
    JSON.stringify(new URL('../src/features/parent-links/publicModel.ts', import.meta.url).href),
  );
const api = await import(url(source));
test('공개 링크 조회·입금 요청은 인증·쿠키 없이 명세 경로로만 요청한다', async () => {
  globalThis.__publicRequest = async (path, options) => {
    calls.push({ path, options });
    return path.includes('/invoices/')
      ? { ...invoice(), status: options.method === 'POST' ? 'CONFIRM_REQUESTED' : 'PARTIAL' }
      : tutoring();
  };
  try {
    const signal = new AbortController().signal;
    await api.getParentTutoring('token/value', signal);
    await api.getParentInvoice('token/value', '4', signal);
    await api.requestParentConfirmation('token/value', '4', signal);
    assert.deepEqual(
      calls.map((v) => v.path),
      [
        '/api/v1/links/token%2Fvalue',
        '/api/v1/links/token%2Fvalue/invoices/4',
        '/api/v1/links/token%2Fvalue/invoices/4/confirm-requests',
      ],
    );
    for (const { options } of calls) {
      assert.equal(options.auth, false);
      assert.equal(options.credentials, 'omit');
      assert.equal(options.signal, signal);
      assert.equal(options.body, undefined);
    }
    assert.equal(calls[2].options.method, 'POST');
    await assert.rejects(api.getParentInvoice('token', '0', signal));
    assert.equal(calls.length, 3);
  } finally {
    delete globalThis.__publicRequest;
  }
});

test('숙제 알림 동의는 본문·인증 없이 보내고 동의 결과가 아니면 실패한다', async () => {
  const sent = [];
  let result = { agreed: true, agreedAt: '2026-12-22T10:00:00' };
  globalThis.__publicRequest = async (path, options) => {
    sent.push({ path, options });
    return result;
  };
  try {
    const signal = new AbortController().signal;
    await api.agreeGuardianConsent('token/value', signal);
    assert.equal(sent[0].path, '/api/v1/links/token%2Fvalue/guardian-consent');
    assert.deepEqual(sent[0].options, {
      method: 'POST',
      auth: false,
      credentials: 'omit',
      signal,
    });
    result = { agreed: false };
    await assert.rejects(api.agreeGuardianConsent('token', signal));
  } finally {
    delete globalThis.__publicRequest;
  }
});

test('실제 수업 계획서만 허용하고 공유 일정의 비어 있는 수업 시각을 임의로 채우지 않는다', () => {
  const result = parseParentTutoring({
    ...tutoring(),
    plan: {
      periodLabel: '3개월',
      frequencyLabel: '주 2회',
      totalLessons: 24,
      goalLine: '서버 목표',
      textbooks: { main: '서버 주교재', sub: null },
      stages: [{ sortOrder: 1, periodLabel: '1~2주', name: '서버 단계', content: '서버 계획' }],
      teacherIntro: null,
      editedAt: null,
      consultMemo: '노출금지',
      accountNumber: '노출금지',
    },
    upcoming: [{ type: 'SHARED_EVENT', date: '2026-12-22', startTime: null, category: 'EXAM' }],
  });
  assert.equal(result.plan.goalLine, '서버 목표');
  assert.equal('consultMemo' in result.plan, false);
  assert.equal('accountNumber' in result.plan, false);
  assert.equal(result.upcoming[0].startTime, null);
});

test('숙제 알림 동의 철회는 공개 DELETE 뒤 서버 상태가 해제됐는지 확인한다', async () => {
  const sent = [];
  let agreed = false;
  globalThis.__publicRequest = async (path, options) => {
    sent.push({ path, options });
    if (options.method === 'DELETE') return null;
    return { ...tutoring(), homeworkConsent: { visible: true, agreed } };
  };
  try {
    const signal = new AbortController().signal;
    await api.revokeGuardianConsent('token/value', signal);
    assert.equal(sent[0].path, '/api/v1/links/token%2Fvalue/guardian-consent');
    assert.deepEqual(sent[0].options, {
      method: 'DELETE',
      auth: false,
      credentials: 'omit',
      signal,
    });
    assert.equal(sent[1].path, '/api/v1/links/token%2Fvalue');
    agreed = true;
    await assert.rejects(api.revokeGuardianConsent('token/value', signal), /철회 결과/);
  } finally {
    delete globalThis.__publicRequest;
  }
});

test('공개 계획서의 교재 단위를 Unit·단원·Chapter로 구분하고 알 수 없는 단위를 만들지 않는다', () => {
  const value = tutoring();
  value.info.textbooks = [
    { name: 'Unit 교재', progressUnit: 'UNIT', startPosition: 3 },
    { name: '단원 교재', progressUnit: 'SECTION', startPosition: 2 },
    { name: 'Chapter 교재', progressUnit: 'CHAPTER', startPosition: 4 },
    { name: '직접 단위', progressUnit: 'CUSTOM', customUnitLabel: '강', startPosition: 5 },
  ];
  assert.deepEqual(
    parseParentTutoring(value).info.textbooks.map((v) => v.start),
    ['Unit 3', '2단원', 'Chapter 4', '5강'],
  );
  value.info.textbooks = [{ name: '교재', progressUnit: 'UNKNOWN', startPosition: 2 }];
  assert.throws(() => parseParentTutoring(value));
});
test('지난 미납은 별도 필드로 보존하고 이번 금액·입금액·잔액에 합산하지 않는다', () => {
  const v = parseParentInvoice(
    { ...invoice(), previousUnpaidAmount: 50000, status: 'CONFIRM_REQUESTED' },
    '4',
  );
  assert.equal(v.previousUnpaidAmount, 50000);
  assert.equal(v.amount, 375000);
  assert.equal(v.paidAmount, 100000);
  assert.equal(v.balance, 275000);
  assert.equal(mayRequestConfirmation(v), false);
});
