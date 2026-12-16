import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

class ApiError extends Error {
  constructor(status) {
    super('요청 실패');
    this.status = status;
  }
}
const source = readFileSync(new URL('../src/apis/billing.ts', import.meta.url), 'utf8');
const code = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
function billing(enabled, request) {
  const loaded = { exports: {} };
  runInNewContext(code, {
    exports: loaded.exports,
    module: loaded,
    require: (name) => {
      assert.equal(name, './client');
      return { request, ApiError };
    },
    process: {
      env: {
        EXPO_PUBLIC_PAYMENT_IDEMPOTENCY_ENABLED:
          enabled === undefined ? undefined : enabled ? 'true' : 'false',
      },
    },
    crypto: { randomUUID },
  });
  return loaded.exports;
}
test('명시적으로 비활성화한 경우에는 중복 방지 헤더를 전송하지 않는다', async () => {
  const calls = [];
  const api = billing(false, async (path, options) => {
    calls.push({ path, options });
    return { item: {} };
  });
  await api.confirmPayment('301', 120000);
  assert.equal(calls[0].path, '/api/v1/invoices/301/payments');
  assert.equal(calls[0].options.idempotencyKey, undefined);
  assert.equal(calls[0].options.body.amount, 120000);
});
test('중복 방지 활성화 시 결과를 알 수 없는 실패의 재시도는 같은 키를 사용한다', async () => {
  const calls = [];
  const api = billing(true, async (_path, options) => {
    calls.push(options);
    if (calls.length === 1) throw new TypeError('연결 끊김');
    return { item: {} };
  });
  await assert.rejects(api.confirmPayment('301', 120000));
  await api.confirmPayment('301', 120000);
  assert.equal(calls[0].idempotencyKey, calls[1].idempotencyKey);
  assert.match(
    calls[0].idempotencyKey,
    /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/,
  );
  await api.confirmPayment('301', 80000);
  assert.notEqual(calls[1].idempotencyKey, calls[2].idempotencyKey);
});
test('같은 입금의 동시 호출은 요청 하나를 공유한다', async () => {
  let resolve;
  let count = 0;
  const api = billing(true, () => {
    count++;
    return new Promise((done) => {
      resolve = done;
    });
  });
  const first = api.confirmPayment('301', 120000),
    second = api.confirmPayment('301', 120000);
  assert.equal(first, second);
  assert.equal(count, 1);
  resolve({ item: {} });
  await Promise.all([first, second]);
});
test('처리 결과가 불확실한 요청을 다른 금액으로 바꾸어 중복 저장하지 않는다', async () => {
  let count = 0;
  const api = billing(true, async () => {
    count++;
    throw new TypeError('연결 끊김');
  });
  await assert.rejects(api.confirmPayment('301', 120000));
  await assert.rejects(api.confirmPayment('301', 80000), /이전 입금 확인 결과/);
  assert.equal(count, 1);
});
test('저장되지 않은 유효성 오류 뒤에는 수정한 금액으로 새 요청을 보낼 수 있다', async () => {
  const calls = [];
  const api = billing(true, async (_path, options) => {
    calls.push(options);
    if (calls.length === 1) throw new ApiError(400);
    return { item: {} };
  });
  await assert.rejects(api.confirmPayment('301', 120000));
  await api.confirmPayment('301', 80000);
  assert.notEqual(calls[0].idempotencyKey, calls[1].idempotencyKey);
});

test('기본 설정에서 실제 명세의 중복 방지 UUID를 전송한다', async () => {
  let sent;
  const api = billing(undefined, async (_path, options) => {
    sent = options;
    return { item: {} };
  });
  await api.confirmPayment('301', 10000);
  assert.match(sent.idempotencyKey, /^[a-f0-9-]{36}$/);
});
