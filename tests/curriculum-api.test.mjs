import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';
import { parsePass, parsePasses } from '../src/features/curriculum/model.ts';
import { voucherStatusFor } from '../src/features/curriculum/input.ts';
const pass = () => ({
  passId: 21,
  status: 'AVAILABLE',
  expiresAt: '2027-01-15T10:00:00',
  extended: false,
  extendable: true,
  usedStudentName: null,
});
test('이용권 목록이 없으면 빈 보유 목록으로 꾸미지 않고 연장 여부를 검증한다', () => {
  assert.equal(parsePass(pass()).extendable, true);
  assert.throws(() => parsePass({ ...pass(), status: 'USED' }));
  assert.throws(() => parsePass({ ...pass(), extended: true }));
  assert.throws(() => parsePass({ ...pass(), expiresAt: 'invalid' }));
  assert.throws(() => parsePasses({ availableCount: 0, hasPendingRequest: false }));
  assert.equal(
    parsePasses({ availableCount: 0, hasPendingRequest: false, items: [] }).items.length,
    0,
  );
  assert.throws(() =>
    parsePasses({ availableCount: 2, hasPendingRequest: false, items: [pass(), pass()] }),
  );
});
const url = (s) =>
  `data:text/javascript;base64,${Buffer.from(ts.transpileModule(s, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText).toString('base64')}`;
let source = await readFile(new URL('../src/apis/curriculum.ts', import.meta.url), 'utf8');
for (const [name, path] of [
  ['@/features/curriculum/model', '../src/features/curriculum/model.ts'],
  ['@/features/student-detail/model', '../src/features/student-detail/model.ts'],
])
  source = source
    .replaceAll(
      JSON.stringify(name),
      JSON.stringify(url(await readFile(new URL(path, import.meta.url), 'utf8'))),
    )
    .replaceAll(
      "'" + name + "'",
      JSON.stringify(url(await readFile(new URL(path, import.meta.url), 'utf8'))),
    );
source = source
  .replace(
    "'./client'",
    JSON.stringify(url('export const request=(p,o)=>globalThis.__passRequest(p,o);')),
  )
  .replace(
    "'./users'",
    JSON.stringify(url('export const getSettings=s=>globalThis.__passSettings(s);')),
  );
const api = await import(url(source));
test('연장 전 최신 이용권을 조회하고 서버가 허용한 ID에 한 번만 POST한다', async () => {
  const calls = [];
  const signal = new AbortController().signal;
  globalThis.__passSettings = async (s) => {
    assert.equal(s, signal);
    return { curriculumPass: { availableCount: 1, hasPendingRequest: false, items: [pass()] } };
  };
  globalThis.__passRequest = async (p, o) => {
    calls.push({ p, o });
    return { ...pass(), extended: true, extendable: false, expiresAt: '2027-02-15T10:00:00' };
  };
  const result = await api.extendCurriculumPass('21', signal);
  assert.equal(result.extended, true);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].p, '/api/v1/curriculum-passes/21/extensions');
  assert.equal(calls[0].o.method, 'POST');
  assert.equal(calls[0].o.body, undefined);
  await assert.rejects(api.extendCurriculumPass('22', signal));
  assert.equal(calls.length, 1);
});
test('사용·연장된 이용권과 응답 유실에 자동 POST 재시도를 하지 않는다', async () => {
  let posts = 0;
  const signal = new AbortController().signal;
  globalThis.__passSettings = async () => ({
    curriculumPass: {
      availableCount: 1,
      hasPendingRequest: false,
      items: [{ ...pass(), extended: true, extendable: false }],
    },
  });
  globalThis.__passRequest = async () => {
    posts++;
    throw new Error('연결 끊김');
  };
  await assert.rejects(api.extendCurriculumPass('21', signal));
  assert.equal(posts, 0);
  globalThis.__passSettings = async () => ({
    curriculumPass: { availableCount: 1, hasPendingRequest: false, items: [pass()] },
  });
  await assert.rejects(api.extendCurriculumPass('21', signal));
  assert.equal(posts, 1);
});

test('쓸 이용권이 있거나 이미 만든 학생은 입금 확인 중이어도 막지 않는다', () => {
  const passes = (availableCount, hasPendingRequest) => ({ availableCount, hasPendingRequest });
  assert.equal(voucherStatusFor(false, passes(0, true)), 'pending');
  assert.equal(voucherStatusFor(false, passes(1, true)), 'available');
  assert.equal(voucherStatusFor(false, passes(1, false)), 'available');
  assert.equal(voucherStatusFor(false, passes(0, false)), 'required');
  assert.equal(voucherStatusFor(true, passes(0, true)), 'used');
});

test('연장 응답 유실은 동일 이용권의 실제 연장 결과로 복구하고 POST는 반복하지 않는다', async () => {
  let reads = 0,
    posts = 0;
  const extended = {
    ...pass(),
    extended: true,
    extendable: false,
    expiresAt: '2027-02-15T10:00:00',
  };
  globalThis.__passSettings = async () => ({
    curriculumPass: {
      availableCount: 1,
      hasPendingRequest: false,
      items: [++reads === 1 ? pass() : extended],
    },
  });
  globalThis.__passRequest = async () => {
    posts++;
    throw new TypeError('응답 유실');
  };
  assert.deepEqual(await api.extendCurriculumPass('21', new AbortController().signal), extended);
  assert.equal(reads, 2);
  assert.equal(posts, 1);
  reads = 0;
  globalThis.__passSettings = async () => ({
    curriculumPass: {
      availableCount: 1,
      hasPendingRequest: false,
      items: [++reads === 1 ? pass() : { ...extended, passId: 22 }],
    },
  });
  await assert.rejects(api.extendCurriculumPass('21', new AbortController().signal), /응답 유실/);
  assert.equal(posts, 2);
});
