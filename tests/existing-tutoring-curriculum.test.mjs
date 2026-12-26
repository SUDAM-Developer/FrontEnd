import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';
import { prefillSubject } from '../src/features/curriculum/apiModel.ts';
const url = (source) =>
  `data:text/javascript;base64,${Buffer.from(
    ts.transpileModule(source, {
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    }).outputText,
  ).toString('base64')}`;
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
  [
    '@/features/curriculum/apiModel',
    new URL('../src/features/curriculum/apiModel.ts', import.meta.url).href,
  ],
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
    goal: choice('SCHOOL_EXAM'),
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
    assert.deepEqual(calls[2].body.goal, { code: 'SCHOOL_EXAM' });
  } finally {
    delete globalThis.__linkRequest;
  }
});
