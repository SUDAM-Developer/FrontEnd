import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';
import {
  eventBody,
  parseEvent,
  eventInput,
  validEventDate,
} from '../src/features/schedule/eventModel.ts';
const input = () => ({
  category: '학교 시험',
  tutoringId: 7,
  date: '2026-12-15',
  memo: ' 시험 준비 ',
  visibleToParent: true,
});
const event = () => ({
  eventId: 33,
  category: 'EXAM',
  categoryName: '학교 시험',
  tutoringId: 7,
  studentName: '서버학생',
  date: '2026-12-15',
  memo: '시험 준비',
  shareWithParent: true,
});
test('일정 코드를 실제 계약으로 변환하고 날짜·메모·공유 대상 오류를 차단한다', () => {
  assert.deepEqual(eventBody(input()), {
    category: 'EXAM',
    categoryOther: null,
    tutoringId: 7,
    date: '2026-12-15',
    memo: '시험 준비',
    shareWithParent: true,
  });
  assert.equal(validEventDate('2026-02-30'), false);
  assert.equal(validEventDate('2028-02-29'), true);
  for (const patch of [
    { category: 'UNKNOWN' },
    { date: '2026-02-30' },
    { memo: '가'.repeat(41) },
    { tutoringId: null },
    { tutoringId: 0 },
  ])
    assert.throws(() => eventBody({ ...input(), ...patch }));
  assert.equal(
    eventBody({ ...input(), tutoringId: null, visibleToParent: false, memo: '' }).memo,
    null,
  );
});
test('저장한 일정의 ID·학생·공유 값을 수정 시트에 복원한다', () => {
  assert.deepEqual(eventInput(event()), { ...input(), memo: '시험 준비', categoryOther: '' });
  assert.throws(() => parseEvent({ ...event(), eventId: 0 }));
  assert.throws(() => parseEvent({ ...event(), tutoringId: null }));
});
const url = (s) =>
  `data:text/javascript;base64,${Buffer.from(ts.transpileModule(s, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText).toString('base64')}`;
const model = url(
  await readFile(new URL('../src/features/schedule/eventModel.ts', import.meta.url), 'utf8'),
);
const client = url(
  'export class ApiError extends Error {constructor(status){super("일정 저장 오류");this.status=status;}};export const request=(p,o)=>globalThis.__eventRequest(p,o);',
);
let source = await readFile(new URL('../src/apis/events.ts', import.meta.url), 'utf8');
source = source
  .replace("'./client'", JSON.stringify(client))
  .replace("'@/features/schedule/eventModel'", JSON.stringify(model))
  .replace(
    "'@/features/lesson-api/recovery'",
    JSON.stringify(
      url(
        'const keys=new Set();export const isUncertain=k=>keys.has(k);export const markUncertain=k=>keys.add(k);',
      ),
    ),
  );
source = source.replace("'./session'", JSON.stringify(url('export const sessionRevision=()=>0;')));
const api = await import(url(source));
const { ApiError } = await import(client);
test('일정 추가·수정·삭제는 정확한 경로·본문으로 전송하고 수정 ID를 확인한다', async () => {
  const calls = [];
  globalThis.__eventRequest = async (p, o) => {
    calls.push({ p, o });
    return o.method === 'DELETE' ? null : event();
  };
  const signal = new AbortController().signal;
  await api.saveEvent(input(), signal);
  await api.saveEvent(input(), signal, 33);
  await api.deleteEvent(33, signal);
  assert.deepEqual(
    calls.map((c) => [c.p, c.o.method]),
    [
      ['/api/v1/events', 'POST'],
      ['/api/v1/events/33', 'PUT'],
      ['/api/v1/events/33', 'DELETE'],
    ],
  );
  assert.deepEqual(calls[0].o.body, eventBody(input()));
  assert.equal('shareTargetValid' in calls[0].o.body, false);
  assert.ok(calls.every((c) => c.o.signal === signal));
  await assert.rejects(api.saveEvent(input(), signal, 34));
  await assert.rejects(api.deleteEvent(0, signal));
});
test('추가 응답 유실 후 같은 본문의 자동·수동 재전송을 막고 입력 오류는 재시도 가능하다', async () => {
  let count = 0;
  globalThis.__eventRequest = async () => {
    count++;
    throw new TypeError('연결 끊김');
  };
  const v = { ...input(), memo: '응답 유실 검증' };
  await assert.rejects(api.saveEvent(v, new AbortController().signal), api.UncertainEventError);
  await assert.rejects(api.saveEvent(v, new AbortController().signal), api.UncertainEventError);
  assert.equal(count, 1);
  globalThis.__eventRequest = async () => {
    count++;
    throw new ApiError(400);
  };
  const bad = { ...input(), memo: '입력 오류 검증' };
  await assert.rejects(api.saveEvent(bad, new AbortController().signal));
  await assert.rejects(api.saveEvent(bad, new AbortController().signal));
  assert.equal(count, 3);
});

test('기타 내용과 메모를 분리해서 저장·복원하고 종류 변경·직접 삭제도 전송한다', async () => {
  const existing = {
    ...event(),
    category: 'ETC',
    categoryName: '학부모 모임',
    categoryOther: '학부모 모임',
    memo: '기존 메모',
  };
  const restored = eventInput(existing);
  assert.equal(restored.categoryOther, '학부모 모임');
  assert.equal(restored.memo, '기존 메모');
  assert.equal(eventBody(restored).categoryOther, '학부모 모임');
  assert.equal(eventBody({ ...restored, categoryOther: '' }).categoryOther, null);
  assert.equal(eventBody({ ...restored, category: '상담' }).categoryOther, null);
  const calls = [];
  globalThis.__eventRequest = async (p, o) => {
    calls.push({ p, o });
    return existing;
  };
  await api.saveEvent({ ...restored, date: '2026-12-16' }, new AbortController().signal, 33);
  assert.equal(calls[0].o.body.categoryOther, '학부모 모임');
  assert.equal(calls[0].o.body.memo, '기존 메모');
  assert.equal(calls[0].o.method, 'PUT');
});

test('기타 20자·빈 값과 메모 40자 제한은 각각 적용하고 예전 메모는 옮기지 않는다', () => {
  const base = {
    ...input(),
    category: '기타',
    categoryOther: '가'.repeat(20),
    memo: '나'.repeat(40),
  };
  assert.equal(eventBody(base).categoryOther.length, 20);
  assert.equal(eventBody(base).memo.length, 40);
  assert.throws(() => eventBody({ ...base, categoryOther: '가'.repeat(21) }));
  assert.throws(() => eventBody({ ...base, memo: '나'.repeat(41) }));
  assert.equal(eventBody({ ...base, categoryOther: '   ' }).categoryOther, null);
  const legacy = eventInput({
    ...event(),
    category: 'ETC',
    categoryOther: null,
    memo: '예전에 메모로 저장한 내용',
  });
  assert.equal(legacy.categoryOther, '');
  assert.equal(legacy.memo, '예전에 메모로 저장한 내용');
});
