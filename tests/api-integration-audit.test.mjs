import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';
const url = (s) =>
  `data:text/javascript;base64,${Buffer.from(ts.transpileModule(s, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText).toString('base64')}`;
const { consultBody, restoreConsult, parseCurriculum } = await import(
  url(
    (
      await readFile(new URL('../src/features/curriculum/apiModel.ts', import.meta.url), 'utf8')
    ).replace(
      "'./input'",
      JSON.stringify(new URL('../src/features/curriculum/input.ts', import.meta.url).href),
    ),
  )
);
const student = () => ({
  studentName: '실제학생',
  grade: '중2',
  subject: '사회',
  level: '중위권',
  goal: '내신 대비',
  period: '3개월',
  weekly: '주 2회',
  exam: '',
  memo: '',
  name: '',
});
test('상담 필수값·기타 문자열을 실제 DTO로 변환하고 누락을 임의 선택으로 채우지 않는다', () => {
  const v = consultBody(student());
  assert.equal(v.gradeLevel, 8);
  assert.equal(v.subject, 'SOCIAL');
  assert.deepEqual(v.period, { code: 'M3' });
  assert.equal('name' in v, false);
  assert.throws(() => consultBody({ ...student(), grade: null }));
  assert.throws(() => consultBody({ ...student(), level: '기타' }));
  assert.deepEqual(
    consultBody({ ...student(), level: '기타', other: { level: '내신 70점' } }).currentLevel,
    { code: 'OTHER', other: '내신 70점' },
  );
  assert.throws(() => consultBody({ ...student(), memo: '가'.repeat(2001) }));
  const restored = restoreConsult({
    ...v,
    consultStudentId: 1,
    curriculumId: null,
    readOnly: false,
    currentLevel: { code: 'OTHER', other: '내신 70점' },
    goal: { code: 'SCHOOL_EXAM' },
    period: { code: 'M3' },
    frequency: { code: 'W2' },
  });
  assert.equal(restored.level, '기타');
  assert.equal(restored.other.level, '내신 70점');
});
test('홈 할 일은 전용 서버 합계를 검증하고 누락·음수를 0으로 만들지 않는다', async () => {
  let body;
  let source = await readFile(new URL('../src/apis/home.ts', import.meta.url), 'utf8');
  source = source.replace(
    "'./client'",
    JSON.stringify(url('export const request=(...args)=>globalThis.__auditRequest(...args);')),
  );
  const api = await import(url(source));
  globalThis.__auditRequest = async (path) => {
    assert.equal(path, '/api/v1/home/todos');
    return body;
  };
  try {
    body = {
      unrecordedSessionCount: 8,
      unsentShareCount: 0,
      reportToSendCount: 2,
      unpaidInvoiceCount: 4,
      oldestUnsentShare: null,
      makeupReplyCount: 0,
      oldestMakeupReply: null,
    };
    assert.equal((await api.getHomeTodos()).unrecordedSessionCount, 8);
    body = { ...body, unpaidInvoiceCount: -1 };
    await assert.rejects(api.getHomeTodos());
    body = {};
    await assert.rejects(api.getHomeTodos());
  } finally {
    delete globalThis.__auditRequest;
  }
});
test('발송 기록 전체 탭을 실제 페이지 끝까지 읽고 리포트 목록으로 대체하지 않는다', async () => {
  let source = await readFile(
    new URL('../src/features/settings/apiData.ts', import.meta.url),
    'utf8',
  );
  const req = url('export const request=(...args)=>globalThis.__auditRequest(...args);');
  source = source
    .replace("'@/apis/client'", JSON.stringify(req))
    .replace(
      "'@/features/settings/withdrawalCheck'",
      JSON.stringify(new URL('../src/features/settings/withdrawalCheck.ts', import.meta.url).href),
    )
    .replace("'@/apis/payments'", JSON.stringify(url('export const getPaymentHistory=()=>{};')));
  const api = await import(url(source));
  const calls = [];
  globalThis.__auditRequest = async (path) => {
    calls.push(path);
    const query = new URL('https://api.sudam.app' + path).searchParams;
    const page = Number(query.get('page'));
    return {
      page,
      hasNext: query.get('tab') === 'SENT' && page === 0,
      items: [
        {
          shareId: page + 1,
          kind: 'HOMEWORK',
          studentName: '서버학생',
          recipientRole: 'STUDENT',
          recipientLabel: null,
          channel: 'APP',
          sharedAt: null,
        },
      ],
    };
  };
  try {
    const records = await api.loadSentRecords(new AbortController().signal);
    assert.equal(records.length, 4);
    assert.equal(records[0].title, '다음 숙제');
    assert.equal(records[0].channel, 'app');
    assert.equal(records[0].at, undefined);
    assert(calls.some((v) => v.includes('page=1')));
    assert(calls.every((v) => v.startsWith('/api/v1/shares?')));
  } finally {
    delete globalThis.__auditRequest;
  }
});
test('학부모 캘린더는 교사 인증·쿠키 없이 공개 전용 경로로 요청한다', async () => {
  let source = await readFile(
    new URL('../src/apis/calendarSubscription.ts', import.meta.url),
    'utf8',
  );
  source = source.replace(
    "'./client'",
    JSON.stringify(url('export const request=(...args)=>globalThis.__auditRequest(...args);')),
  );
  const api = await import(url(source));
  let call;
  globalThis.__auditRequest = async (...args) => {
    call = args;
    return {
      feedUrl: 'https://api.sudam.app/cal/token.ics',
      webcalUrl: 'webcal://api.sudam.app/cal/token.ics',
      googleUrl: 'https://calendar.google.com/calendar/r?cid=token',
      issuedAt: '2026-12-17T00:00:00',
    };
  };
  try {
    await api.getParentCalendarSubscription('parent-token');
    assert.equal(call[0], '/api/v1/links/parent-token/calendar-subscription');
    assert.equal(call[1].auth, false);
    assert.equal(call[1].credentials, 'omit');
    assert.equal(call[1].method, 'POST');
    assert.throws(() =>
      api.parseCalendarSubscription({
        feedUrl: 'https://api.sudam.app/cal/a.ics',
        webcalUrl: 'webcal://other.example/cal/a.ics',
        googleUrl: 'https://calendar.google.com/',
      }),
    );
  } finally {
    delete globalThis.__auditRequest;
  }
});
test('잘못된 커리큘럼 응답을 예시 초안으로 대체하지 않는다', () => {
  assert.throws(() => parseCurriculum({ curriculumId: 1 }));
});
