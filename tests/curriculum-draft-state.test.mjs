import test from 'node:test';
import assert from 'node:assert/strict';
import { draftActionDisabled } from '../src/features/curriculum/draftState.ts';

test('커리큘럼 계획을 고치는 중에는 학부모 다시 보내기 및 다음 동작을 막는다', () => {
  assert.equal(draftActionDisabled(null, false), false);
  assert.equal(draftActionDisabled({}, false), true);
  assert.equal(draftActionDisabled({ 1: '수정 중' }, false), true);
  assert.equal(draftActionDisabled(null, true), true);
  assert.equal(draftActionDisabled({ 1: '수정 중' }, true), true);
});
