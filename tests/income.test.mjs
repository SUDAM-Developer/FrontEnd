import test from 'node:test';
import assert from 'node:assert/strict';
import {
  invoiceGroup,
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
