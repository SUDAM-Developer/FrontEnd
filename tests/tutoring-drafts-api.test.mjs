import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';
import { payload, savedDraft, checkout, payment } from './helpers/savedDraftFixture.mjs';
import { parseSavedDraft, comparablePayload } from '../src/features/tutoring/savedDraftModel.ts';
test('저장본 여러 교재·설정·수신자 정보를 유지하고 null과 잘못된 상태를 구분한다', () => {
  const v = savedDraft();
  assert.deepEqual(parseSavedDraft(v), v);
  assert.equal(v.payload.textbooks.length, 2);
  assert.equal(v.payload.invite.parents.length, 2);
  assert.equal(parseSavedDraft(null), null);
  assert.throws(() => parseSavedDraft({ ...v, status: 'UNKNOWN' }));
  assert.throws(() => parseSavedDraft({ ...v, studentName: '다른학생' }));
  assert.throws(() => parseSavedDraft({ ...v, payload: { ...payload(), textbooks: [] } }));
  assert.equal(
    comparablePayload({ ...payload(), draftId: 25 }),
    comparablePayload({ ...payload(), draftId: null }),
  );
});
const url = (s) =>
  `data:text/javascript;base64,${Buffer.from(ts.transpileModule(s, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText).toString('base64')}`;
const client = url(
  'export class ApiError extends Error {constructor(status,code){super("요청 실패");this.status=status;this.code=code;}};export const request=(p,o)=>globalThis.__draftRequest(p,o);',
);
const model = url(
  await readFile(new URL('../src/features/tutoring/savedDraftModel.ts', import.meta.url), 'utf8'),
);
const paymentModel = url(
  await readFile(new URL('../src/features/payment-guide/apiModel.ts', import.meta.url), 'utf8'),
);
let source = await readFile(new URL('../src/apis/tutoringDrafts.ts', import.meta.url), 'utf8');
for (const [name, replacement] of [
  ['./client', client],
  ['./session', url('export const sessionRevision=()=>0;')],
  [
    './payments',
    url(
      'export const getCheckout=(p,s)=>globalThis.__draftCheckout(p,s);export const getPayment=(id,s)=>globalThis.__draftPayment(id,s);',
    ),
  ],
  ['@/features/payment-guide/apiModel', paymentModel],
  ['@/features/tutoring/savedDraftModel', model],
  [
    '@/features/lesson-api/recovery',
    url(
      'const keys=new Set();export const isUncertain=k=>keys.has(k);export const markUncertain=k=>keys.add(k);',
    ),
  ],
])
  source = source.replace("'" + name + "'", JSON.stringify(replacement));
const api = await import(url(source));
test('T-33은 draftId를 제외한 전체 입력을 한 번 저장하고 결제 요청을 별도로 만들지 않는다', async () => {
  const calls = [];
  globalThis.__draftCheckout = async () => checkout();
  globalThis.__draftPayment = async () => payment();
  globalThis.__draftRequest = async (p, o) => {
    calls.push({ p, o });
    return p.endsWith('/current')
      ? null
      : { draftId: 25, studentName: '저장학생', paymentRequest: payment() };
  };
  await api.saveTutoringDraft(
    { ...payload(), draftId: 25 },
    checkout(),
    new AbortController().signal,
  );
  const posts = calls.filter((c) => c.o.method === 'POST');
  assert.equal(posts.length, 1);
  assert.equal(posts[0].p, '/api/v1/tutoring-drafts');
  assert.deepEqual(posts[0].o.body, payload());
  assert.equal(posts[0].o.body.textbooks.length, 2);
});
test('응답 유실 뒤 같은 저장본·구독 요청을 확인하면 POST 없이 복원한다', async () => {
  let posts = 0,
    stored = null;
  globalThis.__draftCheckout = async () => checkout();
  globalThis.__draftPayment = async () => payment();
  globalThis.__draftRequest = async (p, o) => {
    if (p.endsWith('/current')) return stored;
    posts++;
    stored = savedDraft('PENDING');
    throw new TypeError('응답 유실');
  };
  const v = await api.saveTutoringDraft(payload(), checkout(), new AbortController().signal);
  assert.equal(v.draftId, 25);
  await api.saveTutoringDraft(payload(), checkout(), new AbortController().signal);
  assert.equal(posts, 1);
});
test('다른 저장본의 승인 대기를 복원 성공으로 간주하지 않고 안내 변경도 차단한다', async () => {
  let posts = 0;
  globalThis.__draftRequest = async (p, o) => {
    if (o.method === 'POST') posts++;
    return p.endsWith('/current')
      ? {
          ...savedDraft('PENDING'),
          studentName: '다른학생',
          payload: { ...payload(), student: { ...payload().student, name: '다른학생' } },
        }
      : null;
  };
  globalThis.__draftCheckout = async () => ({ ...checkout(), pendingRequestId: 41 });
  await assert.rejects(api.saveTutoringDraft(payload(), checkout(), new AbortController().signal));
  assert.equal(posts, 0);
  globalThis.__draftRequest = async () => null;
  globalThis.__draftCheckout = async () => ({ ...checkout(), amount: 9900 });
  await assert.rejects(
    api.saveTutoringDraft(payload(), checkout(), new AbortController().signal),
    /안내가 변경/,
  );
  assert.equal(posts, 0);
});
test('확인할 수 없는 저장은 새 POST 대신 저장본 조회만 다시 한다', async () => {
  let posts = 0;
  const v = { ...payload(), student: { ...payload().student, name: '미확인학생' } };
  globalThis.__draftCheckout = async () => checkout();
  globalThis.__draftRequest = async (p, o) => {
    if (p.endsWith('/current')) return null;
    posts++;
    throw new TypeError('연결 끊김');
  };
  await assert.rejects(
    api.saveTutoringDraft(v, checkout(), new AbortController().signal),
    api.UncertainDraftError,
  );
  await assert.rejects(
    api.saveTutoringDraft(v, checkout(), new AbortController().signal),
    api.UncertainDraftError,
  );
  assert.equal(posts, 1);
});

test('저장본의 0초를 복원 시 제거하고 비교에서도 같은 일정으로 취급한다', () => {
  const saved = savedDraft();
  const expected = comparablePayload(saved.payload);
  saved.payload.schedules = saved.payload.schedules.map((s) => ({
    ...s,
    startTime: s.startTime + ':00',
    endTime: s.endTime + ':00',
  }));
  assert.equal(comparablePayload(saved.payload), expected);
  const restored = parseSavedDraft(saved);
  assert.ok(
    restored.payload.schedules.every((s) => s.startTime.length === 5 && s.endTime.length === 5),
  );
  assert.ok(saved.payload.schedules.every((s) => s.startTime.length === 8));
});
