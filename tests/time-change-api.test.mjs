import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';
const url = (s) =>
  `data:text/javascript;base64,${Buffer.from(ts.transpileModule(s, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText).toString('base64')}`;
const lessonUrl = url(
  await readFile(new URL('../src/features/lesson-api/model.ts', import.meta.url), 'utf8'),
);
const modelUrl = url(
  (
    await readFile(
      new URL('../src/features/lesson-api/timeChangeModel.ts', import.meta.url),
      'utf8',
    )
  ).replace("'./model'", JSON.stringify(lessonUrl)),
);
const model = await import(modelUrl);
const result = (id = 71) => ({
  timeChangeId: id,
  sessionId: null,
  date: '2026-12-20',
  beforeStartTime: '18:00',
  beforeEndTime: '19:30',
  afterStartTime: '20:00',
  afterEndTime: '21:30',
  status: 'REQUESTED',
});
const options = () => ({
  date: '2026-12-20',
  startTime: '18:00',
  endTime: '19:30',
  hasAcceptedParent: true,
  options: ['19:00', '20:00'],
});
test('서버 후보만 허용하고 미저장 정규 회차의 요청 응답은 sessionId null을 허용한다', () => {
  assert.equal(model.parseTimeChange(result()).sessionId, null);
  assert.throws(() => model.parseTimeChange({ ...result(), status: 'APPLIED' }));
  assert.throws(() => model.parseTimeOptions({ ...options(), options: ['18:00'] }));
  assert.throws(() => model.parseTimeOptions({ ...options(), options: ['25:00'] }));
  assert.throws(() => model.parseTimeChange({ ...result(), date: '2026-02-30' }));
});
const recovery = url(
  'const results=new Map(),uncertain=new Set();export const isUncertain=k=>uncertain.has(k);export const markUncertain=k=>uncertain.add(k);export const readRecovery=k=>results.get(k);export const saveRecovery=(k,v)=>results.set(k,v);',
);
let source = await readFile(new URL('../src/apis/timeChanges.ts', import.meta.url), 'utf8');
for (const [name, replacement] of [
  ['./client', url('export const request=(p,o)=>globalThis.__timeRequest(p,o);')],
  ['./session', url('export const sessionRevision=()=>0;')],
  ['@/features/lesson-api/model', lessonUrl],
  ['@/features/lesson-api/timeChangeModel', modelUrl],
  ['@/features/lesson-api/recovery', recovery],
])
  source = source.replace("'" + name + "'", JSON.stringify(replacement));
const api = await import(url(source));
test('정규 일정 참조를 조회·요청에 그대로 사용하고 저장과 반영을 분리한다', async () => {
  const calls = [];
  globalThis.__timeRequest = async (p, o) => {
    calls.push({ p, o });
    return o.method === 'POST' ? result() : options();
  };
  const signal = new AbortController().signal;
  const v = await api.requestTimeChange(
    7,
    { scheduleId: 51, originalDate: '2026-12-20' },
    '20:00',
    signal,
  );
  assert.equal(v.status, 'REQUESTED');
  assert.equal(calls.length, 2);
  assert.match(calls[0].p, /scheduleId=51&originalDate=2026-12-20/);
  assert.deepEqual(calls[1].o.body, {
    scheduleId: 51,
    originalDate: '2026-12-20',
    startTime: '20:00',
  });
  assert.equal(
    calls.some((c) => c.p.endsWith('/apply')),
    false,
  );
});
test('초대 수락 전에도 변경 요청을 저장하고 사라진 시간 후보만 차단한다', async () => {
  const calls = [];
  globalThis.__timeRequest = async (p, o) => {
    calls.push({ p, o });
    return o.method === 'POST' ? result() : { ...options(), hasAcceptedParent: false };
  };
  const saved = await api.requestTimeChange(
    7,
    { sessionId: 2 },
    '20:00',
    new AbortController().signal,
  );
  assert.equal(saved.status, 'REQUESTED');
  assert.equal(calls.filter((c) => c.o.method === 'POST').length, 1);
  globalThis.__timeRequest = async (p, o) => {
    if (o.method === 'POST') throw new Error('전송하면 안 됨');
    return { ...options(), hasAcceptedParent: false, options: ['19:00'] };
  };
  await assert.rejects(
    api.requestTimeChange(7, { sessionId: 2 }, '20:00', new AbortController().signal),
    /선택한 시간/,
  );
});
test('보냈어요 반영 성공은 캐시하고 응답 유실·충돌 후 재반영을 차단한다', async () => {
  let calls = 0;
  globalThis.__timeRequest = async () => {
    calls++;
    return { ...result(81), status: 'APPLIED', sessionId: 99 };
  };
  await api.applyTimeChange(81);
  await api.applyTimeChange(81);
  assert.equal(calls, 1);
  globalThis.__timeRequest = async () => {
    calls++;
    throw new Error('응답 유실');
  };
  await assert.rejects(api.applyTimeChange(82));
  await assert.rejects(api.applyTimeChange(82), /반영 결과/);
  assert.equal(calls, 2);
});
