import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';
import {
  checkoutView,
  parseCheckout,
  paymentView,
  productParam,
} from '../src/features/payment-guide/apiModel.ts';
const checkout = () => ({
  product: 'BUNDLE',
  productName: '서버 묶음 상품',
  amount: 5400,
  depositorName: '최수민',
  account: { bankName: '서버은행', accountNumber: '123456789012', accountHolder: '서버예금주' },
  introUnlocked: false,
  bundleUpgradeAmount: null,
  pendingRequestId: null,
});
const payment = () => ({
  paymentRequestId: 41,
  product: 'BUNDLE',
  productName: '서버 묶음 상품',
  amount: 5400,
  depositorName: '최수민',
  status: 'PENDING',
  requestedAt: '2026-12-15T01:00:00',
  processedAt: null,
});
test('실제 결제 금액·계좌·입금자명을 사용하고 잘못된 상품·마스킹 계좌를 거절한다', () => {
  const v = checkoutView(parseCheckout(checkout(), 'BUNDLE'));
  assert.equal(v.productPrice, 5400);
  assert.equal(v.transferAmount, 5400);
  assert.equal(v.payerName, '최수민');
  assert.equal(v.account.clipboardText, '123456789012');
  assert.equal(paymentView(payment()).state, 'pending');
  assert.equal(paymentView({ ...payment(), status: 'REJECTED' }).state, 'rejected');
  assert.throws(() => productParam('UNKNOWN'));
  assert.throws(() =>
    parseCheckout(
      { ...checkout(), account: { ...checkout().account, accountNumber: '****1234' } },
      'BUNDLE',
    ),
  );
});
const calls = [];
const url = (s) =>
  `data:text/javascript;base64,${Buffer.from(ts.transpileModule(s, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText).toString('base64')}`;
const client = url('export const request=(p,o)=>globalThis.__paymentRequest(p,o);');
let source = await readFile(new URL('../src/apis/payments.ts', import.meta.url), 'utf8');
source = source
  .replace("'./client'", JSON.stringify(client))
  .replaceAll(
    "'@/features/payment-guide/apiModel'",
    JSON.stringify(new URL('../src/features/payment-guide/apiModel.ts', import.meta.url).href),
  );
const api = await import(url(source));
test('이미 승인 대기면 기존 요청을 사용하고 POST를 새로 보내지 않는다', async () => {
  globalThis.__paymentRequest = async (path, options) => {
    calls.push({ path, options });
    return path.includes('/checkout') ? { ...checkout(), pendingRequestId: 41 } : payment();
  };
  try {
    const result = await api.requestPayment(checkout(), new AbortController().signal);
    assert.equal(result.paymentRequestId, 41);
    assert.equal(calls.filter((v) => v.options.method === 'POST').length, 0);
  } finally {
    delete globalThis.__paymentRequest;
    calls.length = 0;
  }
});
test('입금 요청은 상품만 보내고 응답이 유실돼도 승인 대기를 재조회한다', async () => {
  let posted = false;
  globalThis.__paymentRequest = async (path, options) => {
    calls.push({ path, options });
    if (options.method === 'POST') {
      posted = true;
      throw new Error('응답 유실');
    }
    return path.includes('/checkout')
      ? { ...checkout(), pendingRequestId: posted ? 41 : null }
      : payment();
  };
  try {
    const signal = new AbortController().signal;
    const result = await api.requestPayment(checkout(), signal);
    assert.equal(result.status, 'PENDING');
    const posts = calls.filter((v) => v.options.method === 'POST');
    assert.equal(posts.length, 1);
    assert.deepEqual(posts[0].options.body, { product: 'BUNDLE' });
    assert.ok(calls.every((v) => v.options.signal === signal));
  } finally {
    delete globalThis.__paymentRequest;
    calls.length = 0;
  }
});
test('입금 안내가 바뀌면 새 금액으로 조용히 요청하지 않는다', async () => {
  globalThis.__paymentRequest = async (path, options) => {
    calls.push({ path, options });
    return { ...checkout(), amount: 9900 };
  };
  try {
    await assert.rejects(
      api.requestPayment(checkout(), new AbortController().signal),
      /안내가 변경/,
    );
    assert.equal(calls.length, 1);
    await assert.rejects(api.getPayment('0'));
    assert.equal(calls.length, 1);
  } finally {
    delete globalThis.__paymentRequest;
    calls.length = 0;
  }
});

test('입금 목록은 교사 결제 요청 API를 사용하고 상태 보기는 선택한 요청 ID만 조회한다', async () => {
  const signal = new AbortController().signal;
  const history = [
    payment(),
    { ...payment(), paymentRequestId: 42, status: 'APPROVED', processedAt: '2026-12-16T10:00:00' },
  ];
  const requests = [];
  globalThis.__paymentRequest = async (path, options) => {
    requests.push({ path, options });
    return path === '/api/v1/payment-requests' ? history : history[1];
  };
  try {
    assert.deepEqual(await api.getPaymentHistory(signal), history);
    const selected = await api.getPayment('42', signal);
    assert.equal(paymentView(selected).state, 'approved');
    assert.deepEqual(
      requests.map((r) => r.path),
      ['/api/v1/payment-requests', '/api/v1/payment-requests/42'],
    );
    assert.ok(requests.every((r) => r.options.signal === signal));
    assert.ok(requests.every((r) => !r.options.method || r.options.method === 'GET'));
  } finally {
    delete globalThis.__paymentRequest;
  }
});

test('입금 목록의 잘못된 응답이나 다른 요청 ID의 상세를 성공으로 표시하지 않는다', async () => {
  try {
    globalThis.__paymentRequest = async () => ({ items: [payment()] });
    await assert.rejects(api.getPaymentHistory(), /입금/);
    globalThis.__paymentRequest = async () => [{ ...payment(), status: 'UNKNOWN' }];
    await assert.rejects(api.getPaymentHistory());
    globalThis.__paymentRequest = async () => payment();
    await assert.rejects(api.getPayment('42'));
  } finally {
    delete globalThis.__paymentRequest;
  }
});
