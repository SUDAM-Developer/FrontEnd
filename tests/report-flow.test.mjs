import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';
const moduleUrl = (source) =>
  `data:text/javascript;base64,${Buffer.from(ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText).toString('base64')}`;
const source = (path) => readFile(new URL('../src/' + path, import.meta.url), 'utf8');
const client = moduleUrl(
  'export class ApiError extends Error {constructor(status,code,message){super(message);this.status=status;this.code=code;}} export const request=(path,options)=>globalThis.__reportRequest(path,options);',
);
const reports = moduleUrl(
  (await source('apis/reports.ts')).replace("'./client'", JSON.stringify(client)),
);
const api = await import(reports);
const { ApiError } = await import(client);
const data = await import(
  moduleUrl(
    (await source('features/report/apiData.ts'))
      .replace("'@/apis/client'", JSON.stringify(client))
      .replace(
        "'@/apis/auth'",
        JSON.stringify(
          moduleUrl(
            "export const getMe=(signal)=>globalThis.__reportRequest('/api/v1/members/me',{signal});",
          ),
        ),
      )
      .replace("'@/apis/reports'", JSON.stringify(reports))
      .replace("'./types'", JSON.stringify(moduleUrl(await source('features/report/types.ts')))),
  )
);
const feeInput = await import(
  moduleUrl(
    (await source('features/report/feeInput.ts')).replace(
      "'@/utils/won'",
      JSON.stringify(moduleUrl(await source('utils/won.ts'))),
    ),
  )
);
const invoice = {
  invoiceId: 41,
  amount: 375000,
  previousUnpaidAmount: 20000,
  settlementSessionCnt: 8,
  paymentTiming: 'POSTPAID',
  billedCycleStartDate: '2026-12-01',
  recognizedCount: 7,
  unitPrice: 50000,
  canceledCount: 1,
  deductionAmount: 50000,
  bankName: '테스트은행',
  accountLast4: '0000',
  accountHolder: '테스트',
};
const comment = {
  comment: '저장된 코멘트',
  reviewed: true,
  aiStatus: 'DONE',
  commentSource: 'TEACHER',
  recordChanged: false,
  softenedSentences: [],
};
const report = {
  reportId: 9,
  status: 'GENERATED',
  studentName: '테스트학생',
  period: { startDate: '2026-12-01', endDate: '2026-12-24' },
  stats: { completedCount: 7, targetCount: 8, canceledCount: 1, homeworkRate: 75 },
  understandingLevel: 'MEDIUM',
  progress: [],
  parents: [{ participantId: 11, label: 'MOTHER' }],
};
const deliveries = {
  items: [
    {
      reportId: 9,
      studentName: '테스트학생',
      settlementMonth: '2026-12',
      period: report.period,
      status: 'GENERATED',
      sentAt: null,
      viewedAt: null,
    },
  ],
};

test('리포트 목록과 상세는 실제 보고서 ID·기간·저장 코멘트·인정 회차를 사용한다', async () => {
  const calls = [];
  globalThis.__reportRequest = async (path, options) => {
    calls.push({ path, options });
    if (path.endsWith('/deliveries')) return deliveries;
    if (path.endsWith('/comment')) return comment;
    if (path.endsWith('/invoice')) return invoice;
    if (path.endsWith('/me')) return { name: '테스트선생님' };
    return report;
  };
  try {
    const signal = new AbortController().signal;
    const list = await data.loadReports(signal);
    assert.equal(list.reports[0].id, '9');
    assert.equal(list.reports[0].periodStart, '2026-12-01');
    assert.equal(list.reports[0].settlementMonth, '12월 정산');
    assert.deepEqual(
      calls.map((v) => v.path),
      ['/api/v1/reports/deliveries'],
    );
    const unsent = await data.loadReportDetail('9', signal);
    assert.equal(unsent.invoiceId, '41');
    assert.equal(unsent.data.fee.total, 375000);
    assert.ok(calls.some((v) => v.path.endsWith('/invoice')));
    report.status = 'SENT';
    const detail = await data.loadReportDetail('9', signal);
    assert.equal(detail.invoiceId, '41');
    assert.deepEqual(detail.parents, report.parents);
    assert.equal(detail.data.comment.draft, comment.comment);
    assert.equal(detail.data.comment.reviewed, true);
    assert.equal(detail.data.fee.total, 375000);
    assert.equal(detail.data.fee.previousUnpaidAmount, 20000);
    assert.equal(detail.data.fee.countedSessions, 7);
    assert.ok(calls.every((v) => v.options.signal === signal));
  } finally {
    report.status = 'GENERATED';
    delete globalThis.__reportRequest;
  }
});
test('코멘트 저장과 재조회는 text 본문을 사용하며 공유·입금 요청을 발생시키지 않는다', async () => {
  const calls = [];
  let saved = comment;
  globalThis.__reportRequest = async (path, options) => {
    calls.push({ path, options });
    if (options.method === 'PUT') saved = { ...comment, comment: options.body.text };
    return saved;
  };
  try {
    await api.saveReportComment('9', '수정 코멘트');
    assert.equal((await api.getReportComment('9')).comment, '수정 코멘트');
    assert.deepEqual(
      calls.map((v) => [v.path, v.options.method ?? 'GET']),
      [
        ['/api/v1/reports/9/comment', 'PUT'],
        ['/api/v1/reports/9/comment', 'GET'],
      ],
    );
    assert.deepEqual(calls[0].options.body, { text: '수정 코멘트' });
  } finally {
    delete globalThis.__reportRequest;
  }
});
test('교육비 0원 입력을 유지하고 금액 범위·정수·사유를 검증한다', () => {
  assert.equal(feeInput.nextFeeDigits('', '0'), '0');
  assert.equal(feeInput.nextFeeDigits('375000', '0원'), '0');
  assert.equal(feeInput.nextFeeDigits('0', '0'), '');
  assert.equal(feeInput.nextFeeDigits('', '00012'), '12');
  assert.equal(feeInput.validFeeEdit('0', '금액 조정'), true);
  assert.equal(feeInput.validFeeEdit('10000000', '금액 조정'), true);
  for (const amount of ['', '-1', '1.2', '10000001', 'Infinity'])
    assert.equal(feeInput.validFeeEdit(amount, '금액 조정'), false);
  assert.equal(feeInput.validFeeEdit('1000', '   '), false);
  assert.equal(feeInput.validFeeEdit('1000', '가'.repeat(201)), false);
});

test('교육비 조정은 보고서 ID가 아닌 청구 ID로 0원과 사유를 보내고 입금 API를 호출하지 않는다', async () => {
  const billing = await import(
    moduleUrl(
      (await source('apis/billing.ts')).replace(
        "'./client'",
        JSON.stringify(
          moduleUrl(
            'export const request=(path,options)=>globalThis.__reportRequest(path,options);export class ApiError extends Error {}',
          ),
        ),
      ),
    )
  );
  const calls = [];
  globalThis.__reportRequest = async (path, options) => {
    calls.push({ path, options });
    return { ...invoice, amount: 0 };
  };
  try {
    const signal = new AbortController().signal;
    const response = await billing.adjustInvoice('41', 0, '교육비 조정', signal);
    assert.equal(response.amount, 0);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].path, '/api/v1/invoices/41/adjustments');
    assert.equal(calls[0].options.method, 'POST');
    assert.deepEqual(calls[0].options.body, { amount: 0, reason: '교육비 조정' });
    assert.equal(calls[0].options.signal, signal);
  } finally {
    delete globalThis.__reportRequest;
  }
});

test('정산 교육비는 선불 새 정책·원 미만 버림·직접 조정이 있어도 서버 금액을 보존한다', () => {
  const prepaid = data.invoiceFee({
    ...invoice,
    paymentTiming: 'PREPAID',
    recognizedCount: 8,
    settlementSessionCnt: 4,
    unitPrice: 100000,
    calculatedAmount: 400000,
    amount: 415000,
  });
  assert.equal(prepaid.total, 415000);
  assert.equal(prepaid.calculatedAmount, 400000);
  assert.equal(prepaid.countedSessions, 8);
  assert.match(prepaid.calculationNote, /다음 사이클/);
  const rounded = data.invoiceFee({
    ...invoice,
    recognizedCount: 8,
    settlementSessionCnt: 8,
    unitPrice: 45000,
    calculatedAmount: 360001,
    amount: 360001,
  });
  assert.equal(rounded.total, 360001);
  assert.equal(rounded.calculatedAmount, 360001);
  assert.match(rounded.calculationNote, /원 미만/);
  const first = data.invoiceFee({
    ...invoice,
    recognizedCount: null,
    calculatedAmount: 360000,
    amount: 360000,
  });
  assert.equal(first.countedSessions, null);
});

test('목록의 기간이 없으면 상세 조회 없이 기간을 생략한다', async () => {
  const calls = [];
  globalThis.__reportRequest = async (path) => {
    calls.push(path);
    assert.equal(path, '/api/v1/reports/deliveries');
    return { items: [{ ...deliveries.items[0], period: null }] };
  };
  try {
    const list = await data.loadReports(new AbortController().signal);
    assert.equal(list.reports[0].periodStart, undefined);
    assert.equal(calls.length, 1);
  } finally {
    delete globalThis.__reportRequest;
  }
});

test('교육비 수정 사유는 저장 응답과 재조회 응답에서 같은 값으로 복원한다', () => {
  const saved = { ...invoice, adjustmentReason: '서버에 저장된 사유' };
  assert.equal(data.invoiceFee(saved).editReason, '서버에 저장된 사유');
  assert.equal(data.invoiceFee(JSON.parse(JSON.stringify(saved))).editReason, '서버에 저장된 사유');
  assert.equal(data.invoiceFee({ ...saved, adjustmentReason: null }).editReason, undefined);
  // 동일 금액 저장으로 서버가 사유를 유지하면 입력했던 새 사유로 덮어쓰지 않습니다.
  assert.equal(data.invoiceFee(saved).editReason, saved.adjustmentReason);
});

function detailRequest(invoiceResult) {
  return async (path) => {
    if (path.endsWith('/deliveries')) return deliveries;
    if (path.endsWith('/comment')) return comment;
    if (path.endsWith('/me')) return { name: '선생님' };
    if (path.endsWith('/invoice')) {
      if (invoiceResult instanceof Error) throw invoiceResult;
      return invoiceResult;
    }
    return report;
  };
}

test('발송 전·예약·실패 리포트도 청구 ID·금액·수정 사유를 조회한다', async () => {
  try {
    for (const status of ['GENERATED', 'SCHEDULED', 'FAILED']) {
      report.status = status;
      globalThis.__reportRequest = detailRequest({
        ...invoice,
        adjustmentReason: '이전 수정 사유',
      });
      const value = await data.loadReportDetail('9', new AbortController().signal);
      assert.equal(value.invoiceId, '41');
      assert.equal(value.data.fee.total, 375000);
      assert.equal(value.data.fee.editReason, '이전 수정 사유');
    }
  } finally {
    report.status = 'GENERATED';
    delete globalThis.__reportRequest;
  }
});

test('정확한 청구 없음 응답만 별도 처리하고 리포트 본문·코멘트는 유지한다', async () => {
  globalThis.__reportRequest = detailRequest(new ApiError(404, 'INVOICE404_1', '청구 없음'));
  try {
    const value = await data.loadReportDetail('9', new AbortController().signal);
    assert.equal(value.invoiceId, null);
    assert.equal(value.data.fee, null);
    assert.equal(value.data.studentName, report.studentName);
    assert.equal(value.data.comment.draft, comment.comment);
  } finally {
    delete globalThis.__reportRequest;
  }
});

test('권한·서버·연결·다른 404와 잘못된 성공 응답은 청구 없음으로 숨기지 않는다', async () => {
  try {
    for (const error of [
      new ApiError(403, 'FORBIDDEN', '권한 없음'),
      new ApiError(500, 'ERROR', '서버 오류'),
      new ApiError(404, 'REPORT404_1', '다른 오류'),
      new TypeError('연결 끊김'),
    ]) {
      globalThis.__reportRequest = detailRequest(error);
      await assert.rejects(
        data.loadReportDetail('9', new AbortController().signal),
        (e) => e === error,
      );
    }
    for (const value of [null, {}, { ...invoice, invoiceId: 0 }]) {
      globalThis.__reportRequest = detailRequest(value);
      await assert.rejects(data.loadReportDetail('9', new AbortController().signal), /교육비 안내/);
    }
  } finally {
    delete globalThis.__reportRequest;
  }
});

test('발송 전 조회한 청구 ID로 수정하고 재조회 시 금액·사유와 동일 금액 저장 규칙을 보존한다', async () => {
  const billing = await import(
    moduleUrl((await source('apis/billing.ts')).replace("'./client'", JSON.stringify(client)))
  );
  let stored = { ...invoice, adjustmentReason: '기존 사유' };
  const calls = [];
  globalThis.__reportRequest = async (path, options) => {
    calls.push({ path, options });
    if (path.endsWith('/adjustments')) {
      if (stored.amount !== options.body.amount)
        stored = { ...stored, amount: options.body.amount, adjustmentReason: options.body.reason };
      return stored;
    }
    return detailRequest(stored)(path, options);
  };
  try {
    const signal = new AbortController().signal;
    const initial = await data.loadReportDetail('9', signal);
    assert.equal(initial.data.status, 'created');
    const saved = await billing.adjustInvoice(initial.invoiceId, 0, '교육비 면제', signal);
    assert.equal(data.invoiceFee(saved).editReason, '교육비 면제');
    const reloaded = await data.loadReportDetail('9', signal);
    assert.equal(reloaded.data.fee.total, 0);
    assert.equal(reloaded.data.fee.editReason, '교육비 면제');
    const unchanged = await billing.adjustInvoice(
      reloaded.invoiceId,
      0,
      '저장되지 않는 새 사유',
      signal,
    );
    assert.equal(data.invoiceFee(unchanged).editReason, '교육비 면제');
    assert.ok(
      calls
        .filter((c) => c.options.method === 'POST')
        .every((c) => c.path === '/api/v1/invoices/41/adjustments'),
    );
    assert.ok(!calls.some((c) => c.path.endsWith('/payments') || c.path.endsWith('/send')));
  } finally {
    delete globalThis.__reportRequest;
  }
});

test('교육비 계좌는 최신 응답의 전체 번호를 표시하고 이전 응답만 끝자리로 보완한다', () => {
  assert.equal(
    data.invoiceFee({ ...invoice, accountNumber: '1234567890123' }).account,
    '테스트은행 1234567890123 테스트',
  );
  assert.equal(data.invoiceFee(invoice).account, '테스트은행 ****0000 테스트');
  assert.equal(
    data.invoiceFee({ ...invoice, accountNumber: ' ' }).account,
    '테스트은행 ****0000 테스트',
  );
});
