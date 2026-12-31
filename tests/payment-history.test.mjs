import test from 'node:test';
import assert from 'node:assert/strict';
import {
  paymentHistoryGroups,
  paymentHistoryDate,
} from '../src/features/payment-guide/historyModel.ts';

test('입금 내역은 상품이 같아도 개별 요청을 보존하고 대기·승인·반려를 구분한다', () => {
  const items = [
    { paymentRequestId: 5, status: 'APPROVED', product: 'BUNDLE' },
    { paymentRequestId: 4, status: 'PENDING', product: 'BUNDLE' },
    { paymentRequestId: 3, status: 'REJECTED', product: 'BUNDLE' },
    { paymentRequestId: 2, status: 'PENDING', product: 'BUNDLE' },
  ];
  const groups = paymentHistoryGroups(items);
  assert.deepEqual(
    groups.map((g) => [g.title, g.items.map((v) => v.paymentRequestId)]),
    [
      ['승인 대기', [4, 2]],
      ['승인 완료', [5]],
      ['확인 못함', [3]],
    ],
  );
  assert.equal(
    groups.reduce((n, g) => n + g.items.length, 0),
    items.length,
  );
  assert.equal(items[0].paymentRequestId, 5);
});

test('대기 없음과 전체 빈 내역을 구분할 수 있고 날짜는 서버 한국 시각을 유지한다', () => {
  assert.deepEqual(
    paymentHistoryGroups([]).map((g) => g.items.length),
    [0, 0, 0],
  );
  const groups = paymentHistoryGroups([{ paymentRequestId: 1, status: 'APPROVED' }]);
  assert.equal(groups[0].items.length, 0);
  assert.equal(groups[1].items.length, 1);
  assert.equal(paymentHistoryDate('2026-12-23T01:41:59'), '2026-12-23 01:41');
});
