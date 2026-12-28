import test from 'node:test';
import assert from 'node:assert/strict';
import {
  invoiceGroup,
  canSharePaymentReminder,
  partialPaymentDelta,
  remainingAmount,
  paymentTime,
  paymentReminderText,
} from '../src/features/income/types.ts';
const base = { id: '1', studentName: '학생', billedAmount: 360000, receivedAmount: 120000 };
test('확인 필요는 금액 추정 대신 서버 상태를 우선하며 취소 청구는 제외한다', () => {
  assert.equal(invoiceGroup({ ...base, status: 'CONFIRM_REQUESTED' }), 'confirmation');
  assert.equal(invoiceGroup({ ...base, status: 'PARTIAL' }), 'partial');
  assert.equal(invoiceGroup({ ...base, status: 'PENDING' }), 'unpaid');
  assert.equal(invoiceGroup({ ...base, status: 'PAID' }), 'paid');
  assert.equal(invoiceGroup({ ...base, status: 'CANCELED' }), null);
});
test('현재 받은 총액에서 이미 확인한 금액만 빼고 추가 입금을 보낸다', () => {
  assert.equal(partialPaymentDelta(base, 200000), 80000);
  assert.equal(partialPaymentDelta(base, 120000), null);
  assert.equal(partialPaymentDelta(base, 100000), null);
  assert.equal(partialPaymentDelta(base, 360000), null);
  assert.equal(partialPaymentDelta(base, 360001), null);
  assert.equal(partialPaymentDelta(base, NaN), null);
  assert.equal(partialPaymentDelta(base, 150000.5), null);
});
test('미정산액과 공유 문구는 서버가 내려준 잔액을 사용한다', () => {
  assert.equal(remainingAmount({ ...base, balance: 200000 }), 200000);
  assert(paymentReminderText({ ...base, balance: 200000 }).includes('200,000원'));
});
test('확인 시각이 없으면 날짜를 만들지 않고 한국 시간으로 표시한다', () => {
  assert.equal(paymentTime(null), '');
  assert.equal(paymentTime('not-a-date'), '');
  assert.equal(paymentTime('2026-10-01T00:01:00Z'), '2026/10/01 오전 9:01');
  assert.equal(paymentTime('2026-10-01T09:01:00'), '2026/10/01 오전 9:01');
});

test('미입금·확인 요청·일부 입금만 안내하며 완납·취소·잔액 0원은 공유하지 않는다', () => {
  for (const status of ['PENDING', 'CONFIRM_REQUESTED', 'PARTIAL'])
    assert.equal(canSharePaymentReminder({ ...base, status }), true);
  for (const status of ['PAID', 'CANCELED'])
    assert.equal(canSharePaymentReminder({ ...base, status }), false);
  assert.equal(canSharePaymentReminder({ ...base, status: 'PENDING', balance: 0 }), false);
});
test('입금 전 안내는 일부 입금을 가정하지 않고 청구 이름과 실제 잔액을 표시한다', () => {
  const invoice = {
    ...base,
    receivedAmount: 0,
    status: 'PENDING',
    invoiceName: '첫 8회차',
    balance: 360000,
  };
  assert.equal(canSharePaymentReminder(invoice), true);
  const text = paymentReminderText(invoice);
  assert.match(text, /첫 8회차/);
  assert.match(text, /360,000원/);
  assert.doesNotMatch(text, /일부|이번.*월/);
});

test('확정 입금은 카드·합계를 함께 갱신하며 같은 응답을 다시 반영해도 중복 가산하지 않는다', async () => {
  const { applyConfirmedPayment } = await import('../src/features/income/paymentResult.ts');
  const first = { ...base, receivedAmount: 0, balance: 360000, status: 'PENDING' };
  const other = { ...first, id: '2', billedAmount: 200000, balance: 200000 };
  const data = {
    summary: { expectedAmount: 560000, receivedAmount: 0, outstandingAmount: 560000 },
    invoices: [first, other],
  };
  const partial = { ...first, receivedAmount: 120000, balance: 240000, status: 'PARTIAL' };
  const saved = applyConfirmedPayment(data, partial);
  assert.deepEqual(saved.summary, {
    expectedAmount: 560000,
    receivedAmount: 120000,
    outstandingAmount: 440000,
  });
  assert.equal(saved.invoices[0], partial);
  assert.equal(saved.invoices[1], other);
  assert.deepEqual(applyConfirmedPayment(saved, partial), saved);
  assert.equal(data.invoices[0], first);
});
test('두 번째 일부 입금과 전액 완료는 이미 확인한 금액을 다시 더하지 않는다', async () => {
  const { applyConfirmedPayment } = await import('../src/features/income/paymentResult.ts');
  const partial = { ...base, balance: 240000, status: 'PARTIAL' };
  const data = {
    summary: { expectedAmount: 560000, receivedAmount: 120000, outstandingAmount: 440000 },
    invoices: [partial],
  };
  const next = { ...partial, receivedAmount: 200000, balance: 160000 };
  const saved = applyConfirmedPayment(data, next);
  assert.deepEqual(saved.summary, {
    expectedAmount: 560000,
    receivedAmount: 200000,
    outstandingAmount: 360000,
  });
  const paid = applyConfirmedPayment(saved, {
    ...next,
    receivedAmount: 360000,
    balance: 0,
    status: 'PAID',
  });
  assert.deepEqual(paid.summary, {
    expectedAmount: 560000,
    receivedAmount: 360000,
    outstandingAmount: 200000,
  });
  assert.equal(paid.invoices[0].status, 'PAID');
});
test('서버의 실제 잔액을 사용하고 현재 목록 밖 청구는 합계에 가산하지 않는다', async () => {
  const { applyConfirmedPayment } = await import('../src/features/income/paymentResult.ts');
  const before = { ...base, balance: 300000, status: 'PARTIAL' };
  const data = {
    summary: { expectedAmount: 500000, receivedAmount: 120000, outstandingAmount: 380000 },
    invoices: [before],
  };
  assert.equal(
    applyConfirmedPayment(data, { ...before, receivedAmount: 200000, balance: 210000 }).summary
      .outstandingAmount,
    290000,
  );
  assert.equal(applyConfirmedPayment(data, { ...before, id: 'outside' }), data);
});
