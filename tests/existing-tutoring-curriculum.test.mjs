import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';

const url = (source) =>
  `data:text/javascript;base64,${Buffer.from(
    ts.transpileModule(source, {
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    }).outputText,
  ).toString('base64')}`;
const modelSource = (
  await readFile(new URL('../src/features/curriculum/apiModel.ts', import.meta.url), 'utf8')
).replace(
  "'./input'",
  JSON.stringify(new URL('../src/features/curriculum/input.ts', import.meta.url).href),
);
const modelUrl = url(modelSource);
const { prefillSubject, consultBody, restoreConsult, parseConsult } = await import(modelUrl);
let source = await readFile(new URL('../src/apis/consultCurriculum.ts', import.meta.url), 'utf8');
for (const [name, replacement] of [
  [
    './client',
    url(
      'export class ApiError extends Error {}; export const request=(...args)=>globalThis.__linkRequest(...args);',
    ),
  ],
  ['./session', url('export const subscribeSession=()=>{};')],
  [
    '@/features/student-detail/model',
    new URL('../src/features/student-detail/model.ts', import.meta.url).href,
  ],
  ['@/features/curriculum/apiModel', modelUrl],
])
  source = source.replace("'" + name + "'", JSON.stringify(replacement));
const api = await import(url(source));
const curriculum = (linked = false) => ({
  curriculumId: 31,
  consultStudentId: 12,
  targetTutoringId: 7,
  tutoringId: linked ? 7 : null,
  readOnly: linked,
  aiStatus: 'DONE',
  studentName: '테스트학생',
  textbooks: [],
  stages: [],
  lessonStructure: [],
  memoReflections: [],
});

test('기존 과외용 상담 저장은 tutoringId를 포함하고 연결 확정은 별도 API를 사용한다', async () => {
  const calls = [];
  let linked = false;
  globalThis.__linkRequest = async (path, options) => {
    calls.push({ path, options });
    if (path === '/api/v1/consult-students')
      return { consultStudentId: 12, curriculumId: null, readOnly: false };
    if (path.endsWith('/tutoring-link')) linked = true;
    return curriculum(linked);
  };
  try {
    const signal = new AbortController().signal;
    await api.saveConsult({ tutoringId: 7, studentName: '테스트학생' }, undefined, signal);
    assert.equal(calls[0].options.body.tutoringId, 7);
    const result = await api.linkCurriculumToTutoring(31, 7, signal);
    assert.equal(result.tutoringId, 7);
    const posted = calls.filter((v) => v.options?.method === 'POST');
    assert.deepEqual(
      posted.map((v) => v.path),
      ['/api/v1/consult-students', '/api/v1/curricula/31/tutoring-link'],
    );
    await api.linkCurriculumToTutoring(31, 7, signal);
    assert.equal(calls.filter((v) => v.path.endsWith('/tutoring-link')).length, 1);
  } finally {
    delete globalThis.__linkRequest;
  }
});

test('연결 확정 응답이 유실되면 조회로 성공을 확인하고 다른 과외에는 연결하지 않는다', async () => {
  let linked = false;
  let posts = 0;
  globalThis.__linkRequest = async (path) => {
    if (path.endsWith('/tutoring-link')) {
      posts++;
      linked = true;
      throw new TypeError('response lost');
    }
    return curriculum(linked);
  };
  try {
    const signal = new AbortController().signal;
    assert.equal((await api.linkCurriculumToTutoring(31, 7, signal)).readOnly, true);
    linked = false;
    await assert.rejects(api.linkCurriculumToTutoring(31, 8, signal), /과외/);
    assert.equal(posts, 1);
  } finally {
    delete globalThis.__linkRequest;
  }
});

test('과외의 과목 이름을 상담 입력 칩으로 채운다', () => {
  assert.deepEqual(prefillSubject('수학'), { subject: '수학' });
  assert.deepEqual(prefillSubject('영어 · 수학'), { subject: '영어' });
  assert.deepEqual(prefillSubject('코딩'), { subject: '기타', other: '코딩' });
  assert.deepEqual(prefillSubject(''), { subject: null });
});

test('이름을 바꾸면 나머지 상담 입력을 그대로 담아 상담 학생을 수정한다', async () => {
  const choice = (code) => ({ code, other: null, label: code });
  const student = {
    consultStudentId: 12,
    studentName: '처음이름',
    gradeLevel: 8,
    subject: 'MATH',
    currentLevel: choice('MIDDLE'),
    goals: [choice('SCHOOL_EXAM'), { ...choice('OTHER'), other: '학습 습관' }],
    period: choice('M3'),
    frequency: choice('W2'),
    consultMemo: '메모',
    readOnly: false,
  };
  const calls = [];
  globalThis.__linkRequest = async (path, options) => {
    calls.push(options);
    return student;
  };
  try {
    const signal = new AbortController().signal;
    await api.renameConsultStudent(12, '처음이름', signal);
    assert.equal(calls.length, 1);
    await api.renameConsultStudent(12, '바꾼이름', signal);
    assert.equal(calls[2].method, 'PATCH');
    assert.equal(calls[2].body.studentName, '바꾼이름');
    assert.equal(calls[2].body.consultMemo, '메모');
    assert.deepEqual(calls[2].body.goals, [
      { code: 'SCHOOL_EXAM' },
      { code: 'OTHER', other: '학습 습관' },
    ]);
    assert.equal('goal' in calls[2].body, false);
  } finally {
    delete globalThis.__linkRequest;
  }
});

test('학생 목표 복수 선택은 저장·복원되고 이전 단일 값도 호환한다', () => {
  const info = {
    studentName: '학생',
    grade: '중2',
    subject: '수학',
    level: '중위권',
    goals: ['내신 대비', '수능 대비', '기타'],
    period: '3개월',
    weekly: '주 2회',
    name: '',
    exam: '시험',
    memo: '상담 메모',
    other: { goal: '학습 습관' },
  };
  const body = consultBody(info);
  assert.deepEqual(body.goals, [
    { code: 'SCHOOL_EXAM' },
    { code: 'SUNEUNG' },
    { code: 'OTHER', other: '학습 습관' },
  ]);
  const choice = (code) => ({ code, other: null, label: code });
  const server = {
    ...body,
    consultStudentId: 12,
    curriculumId: null,
    tutoringId: null,
    readOnly: false,
    currentLevel: choice('MIDDLE'),
    period: choice('M3'),
    frequency: choice('W2'),
  };
  assert.deepEqual(restoreConsult(parseConsult(server)).goals, info.goals);
  assert.equal(restoreConsult(parseConsult(server)).other.goal, '학습 습관');
  const legacy = { ...server, goals: undefined, goal: choice('SCHOOL_EXAM') };
  assert.deepEqual(parseConsult(legacy).goals, [choice('SCHOOL_EXAM')]);
  assert.throws(() => parseConsult({ ...legacy, goals: [] }));
  assert.throws(() => consultBody({ ...info, goals: [] }));
  assert.throws(() => consultBody({ ...info, goals: ['내신 대비', '내신 대비'] }));
});
