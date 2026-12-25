import test from 'node:test';
import assert from 'node:assert/strict';
import { createDraftSaver } from '../src/features/introduction/draftSaver.ts';

test('소개서 덮어쓰기 저장은 직렬로 실행하고 최신 대기 입력만 보낸다', async () => {
  const sent = [];
  let release;
  const saver = createDraftSaver(
    async (value) => {
      sent.push(value);
      if (value === 'first')
        await new Promise((resolve) => {
          release = resolve;
        });
    },
    () => {},
    60000,
  );
  saver.update('first');
  const running = saver.flush();
  saver.update('middle');
  saver.update('last');
  assert.deepEqual(sent, ['first']);
  release();
  assert.equal(await running, true);
  assert.deepEqual(sent, ['first', 'last']);
  await saver.cancel();
});

test('진단 전 취소는 실행 중 요청을 중단하고 대기 저장과 늦은 완료를 폐기한다', async () => {
  const sent = [];
  const states = [];
  let release;
  let signal;
  const saver = createDraftSaver(
    async (value, s) => {
      sent.push(value);
      signal = s;
      await new Promise((resolve) => {
        release = resolve;
      });
    },
    (state) => states.push(state),
    60000,
  );
  saver.update('first');
  void saver.flush();
  saver.update('second');
  const stopped = saver.cancel();
  assert.equal(signal.aborted, true);
  release();
  await stopped;
  assert.deepEqual(sent, ['first']);
  assert.equal(states.at(-1), 'idle');
  saver.update('late');
  await saver.flush();
  assert.deepEqual(sent, ['first']);
});

test('저장 실패 후 재시도는 최신 입력을 유지하고 다시 저장한다', async () => {
  let fails = true;
  const sent = [];
  const saver = createDraftSaver(
    async (value) => {
      sent.push(value);
      if (fails) throw new TypeError('offline');
    },
    () => {},
    60000,
  );
  saver.update('draft');
  assert.equal(await saver.flush(), false);
  fails = false;
  assert.equal(await saver.flush(), true);
  assert.deepEqual(sent, ['draft', 'draft']);
  await saver.cancel();
});
