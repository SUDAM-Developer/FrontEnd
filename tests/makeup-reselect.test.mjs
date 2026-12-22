import test from 'node:test';
import assert from 'node:assert/strict';
import { canReselectMakeup } from '../src/features/home/makeupReselectModel.ts';

const detail = (makeup) => ({ upcoming: { nextLesson: null, makeup } });

test('다른 날짜를 요청한 그 보강일 때만 홈에서 다시 고른다', () => {
  const makeup = { makeupRequestId: 9, status: 'OTHER_DATE_REQUESTED' };
  assert.equal(canReselectMakeup(detail(makeup), 9), true);
  assert.equal(canReselectMakeup(detail(makeup), 8), false);
  assert.equal(canReselectMakeup(detail({ ...makeup, status: 'SENT' }), 9), false);
  assert.equal(canReselectMakeup(detail(null), 9), false);
  assert.equal(canReselectMakeup({ upcoming: null }, 9), false);
});
