import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';
import { parsePreparation, preparationView } from '../src/features/home/preparationModel.ts';
import { parseHomeDaily, homeLesson } from '../src/features/home/homeModel.ts';
const date = '2026-12-15';
const lesson = (changes = {}) => ({
  sessionId: null,
  scheduleId: 51,
  originalDate: date,
  date,
  startTime: '18:00:00',
  endTime: '19:30:00',
  tutoringId: 7,
  studentName: '서버학생',
  subjectName: '수학',
  gradeLabel: '중2',
  regularSchedules: [{ dayOfWeek: 2, startTime: '18:00', endTime: '19:30' }],
  status: 'SCHEDULED',
  sessionType: 'REGULAR',
  hasRecord: false,
  cycle: {
    noInCycle: 4,
    recognizedCount: 3,
    settlementSessionCount: 8,
    isPredicted: false,
    startsNewCycle: false,
  },
  action: 'RECORD',
  ...changes,
});
const preparation = () => ({
  stage: 'PREPARING',
  tabsLocked: true,
  card: {
    completedCount: 1,
    canHide: false,
    steps: [1, 2, 3, 4].map((stepNo) => ({
      stepNo,
      done: stepNo === 1,
      highlight: stepNo === 2,
      subtitle: `서버 설명 ${stepNo}`,
      target: { screen: stepNo === 1 ? 'INTRO_FULL' : 'STUDENT_INFO' },
    })),
  },
  introCard: { state: 'DIAGNOSED', filledCount: 3, sectionCount: 9, price: 5400 },
  pass: null,
});
test('준비 카드의 진행률·추천·설명·가격은 서버 값을 사용한다', () => {
  const result = preparationView(parsePreparation(preparation()));
  assert.equal(result.completedCount, 1);
  assert.equal(result.activeStep, 'student');
  assert.equal(result.subtitles.curriculum, '서버 설명 3');
  assert.equal(result.diagnosisDescription, '9칸 중 3칸 완성 · 소개서 전문 받기 5,400원');
  assert.equal(
    preparationView(
      parsePreparation({
        ...preparation(),
        stage: 'TEACHING',
        tabsLocked: false,
        card: null,
        introCard: null,
      }),
    ),
    undefined,
  );
  assert.throws(() =>
    parsePreparation({ ...preparation(), card: { ...preparation().card, completedCount: 4 } }),
  );
});
test('오늘 수업의 학년·시간표·회차·기록 참조를 그대로 반영하고 회차를 추정하지 않는다', () => {
  const raw = lesson();
  const daily = { date, sessions: [raw], events: [], upcoming: [] };
  parseHomeDaily(daily, date);
  const result = homeLesson(raw);
  assert.equal(result.description, '중2 · 수학');
  assert.equal(result.schedule, '화 18:00 ~ 19:30');
  assert.equal(result.sessionNumber, 4);
  assert.equal(result.source.scheduleId, 51);
  assert.equal(result.recordable, true);
  assert.equal(
    homeLesson(lesson({ cycle: { ...raw.cycle, noInCycle: null, isPredicted: true } }))
      .sessionNumber,
    null,
  );
  for (const value of [
    lesson({ status: 'COMPLETED', hasRecord: true }),
    lesson({ status: 'CANCELED' }),
    lesson({ action: 'NONE' }),
  ])
    assert.equal(homeLesson(value).recordable, false);
  assert.throws(() => parseHomeDaily({ ...daily, date: '2026-12-16' }, date));
});
const url = (s) =>
  `data:text/javascript;base64,${Buffer.from(ts.transpileModule(s, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText).toString('base64')}`;
const dependencies = {
  '@/apis/home': url(
    "export const getHomeTodos=(...args)=>globalThis.__homeRequest('todos',...args);",
  ),
  '@/apis/billing': url(
    "export const getInvoices=(...args)=>globalThis.__homeRequest('invoices',...args);",
  ),
  '@/apis/reports': url(
    "export const getReportDeliveries=(...args)=>globalThis.__homeRequest('reports',...args);",
  ),
  '@/apis/shares': url(
    "export const getUnconfirmedShareCount=(...args)=>globalThis.__homeRequest('shares',...args);",
  ),
  '@/apis/schedules': url(
    "export const getDailySchedule=(date,signal)=>globalThis.__homeRequest('daily',signal,date);",
  ),
  '@/features/schedule/dates': url(`export const todayInSeoul=()=> '${date}';`),
  '@/hooks/useApiResource': url('export const apiMessage=e=>e.message;'),
  './homeModel': new URL('../src/features/home/homeModel.ts', import.meta.url).href,
};
let source = await readFile(new URL('../src/features/home/apiData.ts', import.meta.url), 'utf8');
for (const [key, value] of Object.entries(dependencies))
  source = source.replaceAll(`'${key}'`, JSON.stringify(value));
const api = await import(url(source));
const data = {
  todos: {
    unrecordedSessionCount: 7,
    unsentShareCount: 3,
    reportToSendCount: 0,
    unpaidInvoiceCount: 0,
    oldestUnsentShare: null,
    makeupReplyCount: 1,
    oldestMakeupReply: { makeupRequestId: 5, tutoringId: 9 },
  },
  invoices: { unpaidCount: 0, items: [] },
  reports: { items: [] },
  shares: 3,
  daily: {
    date,
    sessions: [
      lesson(),
      lesson({ sessionId: 42, status: 'COMPLETED', hasRecord: true }),
      lesson({ sessionId: 43, status: 'CANCELED' }),
    ],
  },
};
test('리포트·입금 0건도 수업을 지우거나 첫 과외로 간주하지 않는다', async () => {
  const calls = [];
  globalThis.__homeRequest = async (name, signal, day) => {
    calls.push({ name, signal, day });
    return data[name];
  };
  try {
    const signal = new AbortController().signal;
    const result = await api.loadHomeSummary(signal);
    assert.equal(result.lessons.length, 3);
    assert.equal('firstTutoring' in result, false);
    assert.deepEqual(
      result.tasks.map((v) => v.count),
      [7, 3, 0, 0, 1],
    );
    assert.equal(api.knownTaskTotal(result.tasks), 11);
    assert.equal(result.tasks.at(-1).tutoringId, 9);
    assert.equal(calls.find((v) => v.name === 'daily').day, date);
    assert.ok(calls.every((v) => v.signal === signal));
  } finally {
    delete globalThis.__homeRequest;
  }
});
test('조회 실패를 수업 없음·0건으로 바꾸지 않고 전체 합계도 확정하지 않는다', async () => {
  globalThis.__homeRequest = async (name) => {
    if (['daily', 'todos'].includes(name)) throw new Error('연결 실패');
    return data[name];
  };
  try {
    const result = await api.loadHomeSummary(new AbortController().signal);
    assert.equal(result.lessons, null);
    assert.equal(result.scheduleError, '연결 실패');
    assert.equal(api.knownTaskTotal(result.tasks), null);
    assert.deepEqual(
      result.tasks.map((v) => v.count),
      [null, null, null, null, null],
    );
    assert.deepEqual(result.taskErrors, ['할 일']);
  } finally {
    delete globalThis.__homeRequest;
  }
});
