import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';
import {
  parseRecordForm,
  recordQuery,
  dateRecordReference,
  recordBody,
  toLesson,
  formatRecordDate,
} from '../src/features/lesson-api/model.ts';
const nearby = (date = '2026-12-17') => ({
  sessionId: null,
  scheduleId: 11,
  originalDate: date,
  date,
});
const form = () => ({
  sessionId: null,
  scheduleId: null,
  originalDate: null,
  sessionDate: '2026-12-14',
  startTime: null,
  endTime: null,
  studentName: '학생',
  sameDayCancelRecognized: true,
  noInCycle: 3,
  cycle: { cycleNo: 1, recognizedCount: 2, settlementSessionCount: 8 },
  textbooks: [],
  previousHomework: null,
  record: null,
  sameDayRecordSessionId: null,
  nearbyLesson: nearby(),
});
const record = {
  progress: [],
  understanding: '중',
  previousHomework: '안함',
  nextHomework: '숙제',
  observation: '메모',
};
test('날짜 기록 조회는 회차 참조 없이 날짜만 사용하고 날짜 전용 응답을 허용한다', () => {
  assert.deepEqual(recordQuery({ date: '2026-12-14' }), { date: '2026-12-14' });
  assert.equal(parseRecordForm(form()).startTime, null);
  assert.equal(toLesson(form(), '선생님').dateLabel, '12월 14일 월요일');
  for (const v of [
    { date: '2026-02-30' },
    { date: '2026-12-14', sessionId: 5 },
    { date: '2026-12-14', scheduleId: 11 },
  ])
    assert.throws(() => recordQuery(v));
});
test('±3일 후보 연결은 실제 기록 날짜와 예정 회차 참조를 함께 저장하고 추가 회차는 참조를 제외한다', () => {
  for (const date of ['2026-12-11', '2026-12-17']) {
    const f = parseRecordForm({ ...form(), nearbyLesson: nearby(date) });
    assert.equal(dateRecordReference(f), null);
    const body = recordBody(dateRecordReference(f, 'nearby'), f, record);
    assert.equal(body.recordDate, '2026-12-14');
    assert.equal(body.scheduleId, 11);
    assert.equal(body.originalDate, date);
    const extra = recordBody(dateRecordReference(f, 'extra'), f, record);
    assert.equal(extra.recordDate, '2026-12-14');
    assert.equal('scheduleId' in extra, false);
    assert.equal('sessionId' in extra, false);
  }
});
test('같은 날 예정 수업은 연결하고 후보 없음은 추가 회차, 기존 기록은 새 저장을 막는다', () => {
  assert.deepEqual(dateRecordReference({ ...form(), nearbyLesson: nearby('2026-12-14') }), {
    scheduleId: 11,
    originalDate: '2026-12-14',
    recordDate: '2026-12-14',
  });
  assert.deepEqual(dateRecordReference({ ...form(), nearbyLesson: null }), {
    recordDate: '2026-12-14',
  });
  assert.throws(() => dateRecordReference({ ...form(), sameDayRecordSessionId: 55 }));
  const f = parseRecordForm({ ...form(), nearbyLesson: { ...nearby(), sessionId: 77 } });
  assert.deepEqual(dateRecordReference(f, 'nearby'), { sessionId: 77, recordDate: '2026-12-14' });
});
test('기간 밖·잘못된 날짜·회차 ID의 후보는 저장 대상으로 사용하지 않는다', () => {
  for (const n of [
    nearby('2026-12-18'),
    nearby('2026-12-10'),
    nearby('2026-02-30'),
    { ...nearby(), scheduleId: 0 },
  ])
    assert.throws(() => parseRecordForm({ ...form(), nearbyLesson: n }));
  assert.throws(() => parseRecordForm({ ...form(), sameDayRecordSessionId: 0 }));
});
const url = (s) =>
  `data:text/javascript;base64,${Buffer.from(ts.transpileModule(s, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText).toString('base64')}`;
const model = url(
  await readFile(new URL('../src/features/lesson-api/model.ts', import.meta.url), 'utf8'),
);
let source = await readFile(new URL('../src/apis/lessons.ts', import.meta.url), 'utf8');
source = source
  .replace(
    "'./client'",
    JSON.stringify(url('export const request=(p,o)=>globalThis.__nearbyRequest(p,o);')),
  )
  .replaceAll("'@/features/lesson-api/model'", JSON.stringify(model));
const api = await import(url(source));
test('날짜 조회와 연결 저장은 GET date·POST recordDate 계약을 사용한다', async () => {
  const calls = [];
  globalThis.__nearbyRequest = async (p, o) => {
    calls.push({ p, o });
    return o.method === 'POST' ? { sessionId: 77 } : form();
  };
  const signal = new AbortController().signal;
  try {
    const f = await api.getRecordForm(7, { date: '2026-12-14' }, signal);
    await api.saveLessonRecord(7, recordBody(dateRecordReference(f, 'nearby'), f, record), signal);
    assert.equal(calls[0].p, '/api/v1/tutorings/7/record-form?date=2026-12-14');
    assert.equal(calls[1].p, '/api/v1/tutorings/7/records');
    assert.equal(calls[1].o.body.recordDate, '2026-12-14');
    assert.equal(calls[1].o.body.originalDate, '2026-12-17');
    assert.ok(calls.every((c) => c.o.signal === signal));
  } finally {
    delete globalThis.__nearbyRequest;
  }
});

test('기록 날짜는 월·일·요일로 표시하고 시간대와 잘못된 날짜에 영향받지 않는다', () => {
  assert.equal(formatRecordDate('2026-10-14'), '10월 14일 수요일');
  assert.equal(formatRecordDate('2026-12-31'), '12월 31일 목요일');
  assert.throws(() => formatRecordDate('2026-02-30'));
});
