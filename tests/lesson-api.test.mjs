import test from 'node:test';
import assert from 'node:assert/strict';
import {
  lessonRef,
  parseRecordForm,
  toLesson,
  recordBody,
  validProgressValue,
  hasPreviousHomework,
} from '../src/features/lesson-api/model.ts';
const form = () => ({
  sessionId: null,
  scheduleId: 11,
  originalDate: '2026-12-14',
  sessionDate: '2026-12-14',
  startTime: '18:00',
  endTime: '19:30',
  studentName: '테스트',
  sameDayCancelRecognized: true,
  noInCycle: 4,
  cycle: { cycleNo: 1, recognizedCount: 3, settlementSessionCount: 8 },
  textbooks: [
    { textbookId: 71, name: '교재', progressUnit: 'UNIT', customUnitLabel: null, lastPosition: 3 },
  ],
  previousHomework: null,
  record: null,
});
const record = () => ({
  lessonId: '11',
  progress: [{ book: toLesson(form(), '선생님').textbooks[0], value: '5', skipped: false }],
  understanding: '중',
  previousHomework: '안함',
  nextHomework: '연습 1',
  observation: '집중함',
});
test('저장된 회차는 sessionId만, 정규 회차는 일정 ID와 원래 날짜를 사용한다', () => {
  assert.deepEqual(lessonRef({ sessionId: 91, scheduleId: 11, originalDate: '2026-12-14' }), {
    sessionId: 91,
  });
  assert.deepEqual(lessonRef(form()), { scheduleId: 11, originalDate: '2026-12-14' });
  for (const v of [
    {},
    { scheduleId: 0, originalDate: '2026-12-14' },
    { scheduleId: 11, originalDate: '2026-02-30' },
  ])
    assert.throws(() => lessonRef(v));
});
test('교재 ID와 지난 진도를 서버 값으로 유지하고 숫자 진도를 저장한다', () => {
  const f = parseRecordForm(form());
  const lesson = toLesson(f, '테스트 선생님');
  assert.equal(lesson.textbooks[0].id, '71');
  assert.deepEqual(lesson.textbooks[0].suggestions, ['4', '5', '6']);
  assert.equal(lesson.sameDayCancellationCounts, true);
  const body = recordBody(lessonRef(f), f, record());
  assert.deepEqual(body.progress, [{ textbookId: 71, startPosition: 4, endPosition: 5 }]);
  assert.equal(body.understanding, 'MEDIUM');
  assert.equal('previousHomeworkResult' in body, false);
  f.previousHomework = '숙제';
  assert.equal(recordBody(lessonRef(f), f, record()).previousHomeworkResult, 'NOT_DONE');
});
test('건너뛴 교재는 진도 행을 만들지 않고 새 교재·중복 교재·거꾸로 된 진도는 차단한다', () => {
  const f = form();
  const r = record();
  r.progress[0].skipped = true;
  assert.deepEqual(recordBody(lessonRef(f), f, r).progress, []);
  for (const change of [
    (r) => (r.progress[0].book.id = 'local-book-1'),
    (r) => r.progress.push({ ...r.progress[0] }),
    (r) => (r.progress[0].value = '2'),
    (r) => (r.progress[0].value = 'Unit 5'),
    (r) => (r.nextHomework = '가'.repeat(101)),
  ]) {
    const r = record();
    change(r);
    assert.throws(() => recordBody(lessonRef(f), f, r));
  }
});
test('잘못된 기록 응답과 이미 작성된 기록을 새 기록 화면으로 열지 않는다', () => {
  for (const change of [
    (f) => (f.record = {}),
    (f) => (f.textbooks[0].textbookId = 0),
    (f) => (f.textbooks[0].lastPosition = -1),
    (f) => (f.cycle.settlementSessionCount = 0),
    (f) => f.textbooks.push({ ...f.textbooks[0] }),
  ]) {
    const f = form();
    change(f);
    assert.throws(() => parseRecordForm(f));
  }
});

test('숙제가 없는 회차는 수행 결과를 만들지 않고 숙제가 있으면 세 선택지만 저장한다', () => {
  const f = form();
  f.previousHomework = '   ';
  assert.equal(hasPreviousHomework(f.previousHomework), false);
  assert.equal(toLesson(f, '선생님').previousHomework, null);
  assert.equal('previousHomeworkResult' in recordBody(lessonRef(f), f, record()), false);
  f.previousHomework = '지난 숙제';
  for (const [label, code] of [
    ['완료', 'DONE'],
    ['일부', 'PARTIAL'],
    ['안함', 'NOT_DONE'],
  ])
    assert.equal(
      recordBody(lessonRef(f), f, { ...record(), previousHomework: label }).previousHomeworkResult,
      code,
    );
  assert.throws(() => recordBody(lessonRef(f), f, { ...record(), previousHomework: '미평가' }));
});
test('작성·수정 진도는 서버 정수 범위 안에 있고 범위를 넘는 추천·저장을 만들지 않는다', () => {
  assert.equal(validProgressValue('2147483647'), true);
  for (const v of ['2147483648', '-1', '1.5', '1e3', ''])
    assert.equal(validProgressValue(v), false);
  const f = form();
  f.textbooks[0].lastPosition = 2147483646;
  assert.deepEqual(toLesson(f, '선생님').textbooks[0].suggestions, ['2147483647']);
  assert.throws(() =>
    recordBody(lessonRef(form()), form(), {
      ...record(),
      progress: [{ ...record().progress[0], value: '2147483648' }],
    }),
  );
});

test('지난 진도와 같으면 같은 시작·끝을 보내고 더 낮은 진도만 차단한다', () => {
  const f = form();
  const lesson = toLesson(f, '선생님');
  assert.equal(lesson.textbooks[0].minimumProgress, 3);
  assert.equal(validProgressValue('3', lesson.textbooks[0].minimumProgress), true);
  assert.equal(validProgressValue('2', lesson.textbooks[0].minimumProgress), false);
  const same = record();
  same.progress[0].value = '3';
  assert.deepEqual(recordBody(lessonRef(f), f, same).progress, [
    { textbookId: 71, startPosition: 3, endPosition: 3 },
  ]);
  const next = record();
  next.progress[0].value = '4';
  assert.deepEqual(recordBody(lessonRef(f), f, next).progress, [
    { textbookId: 71, startPosition: 4, endPosition: 4 },
  ]);
  const lower = record();
  lower.progress[0].value = '2';
  assert.throws(() => recordBody(lessonRef(f), f, lower), /지난 진도와 같거나/);
});

test('지난 진도 0·최대값의 반복 수업과 교재별 최소값을 처리한다', () => {
  for (const last of [0, 2147483647]) {
    const f = form();
    f.textbooks[0].lastPosition = last;
    const r = record();
    r.progress[0].value = String(last);
    assert.deepEqual(recordBody(lessonRef(f), f, r).progress, [
      { textbookId: 71, startPosition: last, endPosition: last },
    ]);
  }
  const f = form();
  f.textbooks.push({ ...f.textbooks[0], textbookId: 72, lastPosition: 10 });
  const lesson = toLesson(f, '선생님');
  const r = record();
  r.progress = lesson.textbooks.map((book) => ({
    book,
    value: String(book.minimumProgress),
    skipped: false,
  }));
  assert.deepEqual(recordBody(lessonRef(f), f, r).progress, [
    { textbookId: 71, startPosition: 3, endPosition: 3 },
    { textbookId: 72, startPosition: 10, endPosition: 10 },
  ]);
  r.progress[1].value = '9';
  assert.throws(() => recordBody(lessonRef(f), f, r));
  r.progress[1].skipped = true;
  assert.equal(recordBody(lessonRef(f), f, r).progress.length, 1);
});
