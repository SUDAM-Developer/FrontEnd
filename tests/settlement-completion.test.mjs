import test from 'node:test';
import assert from 'node:assert/strict';
import { recordCompletion, settlementCompletion } from '../src/features/lesson-api/settlement.ts';
const settled = { settled: true, reportId: 91, invoiceId: 301 };
const pending = { settled: false, reportId: null, invoiceId: null };
test('마지막 기록 응답의 회차·리포트 ID를 사용하고 회차만으로 정산을 추측하지 않는다', () => {
  const result = recordCompletion({
    sessionId: 81,
    noInCycle: 8,
    cycle: { recognizedCount: 8, settlementSessionCount: 8 },
    settlement: settled,
  });
  assert.deepEqual(result, {
    reportId: 91,
    completion: { sessionNumber: 8, completedCount: 8, totalCount: 8, reportReady: true },
  });
  assert.equal(
    recordCompletion({
      sessionId: 81,
      noInCycle: 7,
      cycle: { recognizedCount: 7, settlementSessionCount: 8 },
      settlement: pending,
    }).completion.reportReady,
    false,
  );
  assert.equal(settlementCompletion(pending, 8, 8).reportReady, false);
});
test('인정 휴강으로 정산된 결과도 같은 리포트로 연결하고 미인정 휴강은 생성됐다고 표시하지 않는다', () => {
  assert.deepEqual(settlementCompletion(settled, 8, 8), { reportReady: true, reportId: 91 });
  assert.deepEqual(settlementCompletion(pending, 7, 8), { reportReady: false, reportId: null });
});
test('리포트·청구 ID가 없거나 회차 응답이 잘못되면 완료로 꾸미지 않는다', () => {
  for (const value of [
    { ...settled, reportId: null },
    { ...settled, invoiceId: null },
    { ...settled, reportId: 0 },
  ])
    assert.throws(() => settlementCompletion(value, 8, 8));
  assert.throws(() => settlementCompletion(settled, 7, 8));
  assert.throws(() => settlementCompletion(settled, -1, 8));
  assert.throws(() =>
    recordCompletion({
      sessionId: 81,
      noInCycle: 0,
      cycle: { recognizedCount: 8, settlementSessionCount: 8 },
      settlement: settled,
    }),
  );
});
