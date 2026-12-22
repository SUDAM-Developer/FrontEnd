import test from 'node:test';
import assert from 'node:assert/strict';
import { parseWithdrawalCheck } from '../src/features/settings/withdrawalCheck.ts';
const response = (changes = {}) => ({
  pendingConfirmCount: 1,
  pendingConfirms: [{ invoiceId: 4, tutoringId: 7, studentName: '서버학생', balance: 275000 }],
  hasPendingPayment: false,
  hasActiveSubscription: true,
  hasAvailablePass: false,
  ...changes,
});
test('탈퇴 전 확인은 서버의 건수·잔액·여부를 그대로 쓴다', () => {
  assert.deepEqual(parseWithdrawalCheck(response()), {
    pendingCount: 1,
    payments: [{ studentName: '서버학생', amount: 275000 }],
    hasPendingPayment: false,
    hasActiveSubscription: true,
    hasAvailablePass: false,
  });
});
test('빠진 값이 있으면 해당 없음으로 보지 않고 실패한다', () => {
  for (const value of [
    null,
    response({ hasAvailablePass: undefined }),
    response({ pendingConfirms: [] }),
    response({ pendingConfirmCount: 0 }),
  ])
    assert.throws(() => parseWithdrawalCheck(value));
});
