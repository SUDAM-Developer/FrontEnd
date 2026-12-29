import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';
class ApiError extends Error {
  constructor(status, code = 'FAIL') {
    super('요청 실패');
    this.status = status;
    this.code = code;
  }
}
const code = ts.transpileModule(
  readFileSync(new URL('../src/apis/tutorings.ts', import.meta.url), 'utf8'),
  { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } },
).outputText;
function setup(request, crypto = { randomUUID }) {
  const loaded = { exports: {} };
  let revision = 1,
    listener;
  const clock = { now: () => 1000 };
  runInNewContext(code, {
    exports: loaded.exports,
    module: loaded,
    crypto,
    Date: clock,
    require: (name) =>
      name === './client'
        ? { request, ApiError }
        : { sessionRevision: () => revision, subscribeSession: (fn) => (listener = fn) },
  });
  return {
    api: loaded.exports,
    clock,
    changeUser() {
      revision++;
      listener();
    },
  };
}
const signal = () => new AbortController().signal;
const body = () => ({ student: { name: '테스트' }, participants: [{ phone: '01011112222' }] });
test('통신 오류 재시도는 같은 UUID와 저장 당시 본문을 사용하고 성공 후 중복 요청하지 않는다', async () => {
  const calls = [];
  let fail = true;
  const { api } = setup(async (p, o) => {
    calls.push({ p, o });
    if (fail) throw new TypeError('통신 오류');
    return { tutoringId: 77 };
  });
  const input = body();
  await assert.rejects(api.createTutoring(input, signal()));
  input.student.name = '바뀐 입력';
  assert.equal(api.hasPendingCreation(), true);
  await assert.rejects(api.createTutoring(input, signal()));
  assert.equal(calls.length, 1);
  fail = false;
  const result = await api.retryTutoringCreation(signal());
  assert.equal(result.tutoringId, 77);
  assert.equal(calls[0].o.idempotencyKey, calls[1].o.idempotencyKey);
  assert.match(calls[0].o.idempotencyKey, /^[a-f0-9-]{36}$/);
  assert.equal(calls[1].o.body.student.name, '테스트');
  assert.equal(calls[1].p, '/api/v1/tutorings');
  await api.createTutoring(body(), signal());
  assert.equal(calls.length, 2);
  assert.equal(api.hasPendingCreation(), false);
});
test('진행 중 중복 호출은 하나로 합치고 처리 중·서버 오류에는 키를 보존한다', async () => {
  let resolve;
  const calls = [];
  const { api } = setup((_p, o) => {
    calls.push(o);
    return new Promise((r) => {
      resolve = r;
    });
  });
  const first = api.createTutoring(body(), signal()),
    second = api.createTutoring(body(), signal());
  assert.equal(first, second);
  assert.equal(calls.length, 1);
  resolve({ tutoringId: 1 });
  await first;
  for (const status of [409, 429, 500]) {
    const keys = [];
    const { api: retry } = setup(async (_p, o) => {
      keys.push(o.idempotencyKey);
      throw new ApiError(status);
    });
    await assert.rejects(retry.createTutoring(body(), signal()));
    await assert.rejects(retry.retryTutoringCreation(signal()));
    assert.equal(keys[0], keys[1]);
  }
});
test('명확한 입력 오류 후에는 수정한 본문을 새 키로 제출하고 키 충돌은 보존한다', async () => {
  const calls = [];
  let fail = true;
  const { api } = setup(async (_p, o) => {
    calls.push(o);
    if (fail) throw new ApiError(400);
    return { tutoringId: 9 };
  });
  await assert.rejects(api.createTutoring(body(), signal()));
  assert.equal(api.hasPendingCreation(), false);
  fail = false;
  await api.createTutoring({ ...body(), student: { name: '수정' } }, signal());
  assert.notEqual(calls[0].idempotencyKey, calls[1].idempotencyKey);
  const { api: collision } = setup(async () => {
    throw new ApiError(422, 'IDEMPOTENCY422_1');
  });
  await assert.rejects(collision.createTutoring(body(), signal()));
  assert.equal(collision.hasPendingCreation(), true);
});
test('계정 변경 후 이전 요청 재시도·늦은 성공 반영을 막는다', async () => {
  let resolve;
  const ctx = setup(() => new Promise((r) => (resolve = r)));
  const pending = ctx.api.createTutoring(body(), signal());
  ctx.changeUser();
  resolve({ tutoringId: 1 });
  await assert.rejects(pending, /로그인 상태/);
  assert.equal(ctx.api.hasPendingCreation(), false);
  await assert.rejects(ctx.api.retryTutoringCreation(signal()));
});
test('보관 기한에 가까운 요청과 UUID를 만들 수 없는 환경에서는 전송하지 않는다', async () => {
  let count = 0;
  const ctx = setup(async () => {
    count++;
    throw new TypeError('통신 오류');
  });
  await assert.rejects(ctx.api.createTutoring(body(), signal()));
  ctx.clock.now = () => 1000 + 23 * 60 * 60 * 1000;
  await assert.rejects(ctx.api.retryTutoringCreation(signal()), /확인 기한/);
  assert.equal(count, 1);
  const { api } = setup(() => {
    throw new Error('호출하면 안 됨');
  }, {});
  await assert.rejects(api.createTutoring(body(), signal()), /안전한 저장 요청/);
});

test('초대 재발송의 학생 대상은 서버가 보호자 동의가 불필요하다고 명시할 때만 포함한다', async () => {
  let needsGuardianConsent = false;
  let receiveStatus = 'LINK';
  const { api } = setup(async () => ({
    tutoringId: 77,
    student: { needsGuardianConsent },
    receivers: [
      { participantId: 1, role: 'PARENT', receiveStatus },
      { participantId: 2, role: 'STUDENT', receiveStatus },
    ],
  }));
  const ids = (values) => Array.from(values, (v) => v.participantId);
  assert.deepEqual(ids(await api.getTutoringRecipients(77, signal(), true, true)), [1, 2]);
  needsGuardianConsent = true;
  assert.deepEqual(ids(await api.getTutoringRecipients(77, signal(), true, true)), [1]);
  needsGuardianConsent = undefined;
  assert.deepEqual(ids(await api.getTutoringRecipients(77, signal(), true, true)), [1]);
  // 숙제 공유 등 기존 호출의 대상 선택은 유지합니다.
  assert.deepEqual(ids(await api.getTutoringRecipients(77, signal(), true)), [1, 2]);
  receiveStatus = 'LINK_REVOKED';
  assert.deepEqual(ids(await api.getTutoringRecipients(77, signal(), true)), []);
  assert.deepEqual(ids(await api.getTutoringRecipients(77, signal(), false)), []);
});

test('수업 시간 겹침은 확정 실패로 안내하고 수정한 입력을 새 요청으로 제출한다', async () => {
  const calls = [];
  const { api } = setup(async (p, o) => {
    calls.push(o);
    if (calls.length === 1) throw new ApiError(409, 'TUTORING409_4');
    return { tutoringId: 78 };
  });
  await assert.rejects(
    api.createTutoring(body(), signal()),
    (error) => error.code === 'TUTORING409_4',
  );
  assert.equal(api.hasPendingCreation(), false);
  await api.createTutoring(
    { ...body(), schedules: [{ dayOfWeek: 1, startTime: '20:00', endTime: '21:00' }] },
    signal(),
  );
  assert.notEqual(calls[0].idempotencyKey, calls[1].idempotencyKey);
});
