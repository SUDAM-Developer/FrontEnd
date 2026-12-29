import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';
import {
  parseLessonUpdate,
  parseSessionHomework,
} from '../src/features/parent-links/sessionDocumentModel.ts';
const lesson = () => ({
  studentName: '학생',
  teacherName: '선생님',
  date: '2026-12-28',
  cycle: { noInCycle: 2, settlementSessionCount: 8 },
  understanding: 'MEDIUM',
  previousHomeworkResult: null,
  progress: [{ textbookName: '교재', startLabel: 'Unit 2', endLabel: 'Unit 3' }],
  nextHomework: null,
  observationMemo: null,
  recentUpdates: [],
});
const homework = () => ({
  teacherName: '선생님',
  date: '2026-12-28',
  textbooks: ['교재'],
  nextHomework: null,
});
test('회차와 실제 진도를 보존하고 없는 숙제·평가는 임의의 완료 값으로 바꾸지 않는다', () => {
  const v = parseLessonUpdate(lesson());
  assert.equal(v.cycle.noInCycle, 2);
  assert.equal(v.progress[0].endLabel, 'Unit 3');
  assert.equal(v.previousHomeworkResult, null);
  assert.equal(v.nextHomework, null);
  for (const change of [
    { date: '2026-02-30' },
    { cycle: { noInCycle: 0, settlementSessionCount: 8 } },
    { understanding: 'TOP' },
    { progress: null },
  ])
    assert.throws(() => parseLessonUpdate({ ...lesson(), ...change }));
});
test('숙제 응답에서 학생 이해도나 코멘트 같은 다른 필드를 화면 모델에 포함하지 않는다', () => {
  assert.deepEqual(
    parseSessionHomework({ ...homework(), understanding: 'LOW', observationMemo: '다른 필드' }),
    homework(),
  );
  assert.throws(() => parseSessionHomework({ ...homework(), textbooks: ['교재', null] }));
});
const url = (s) =>
  `data:text/javascript;base64,${Buffer.from(ts.transpileModule(s, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText).toString('base64')}`;
const model = url(
  await readFile(
    new URL('../src/features/parent-links/sessionDocumentModel.ts', import.meta.url),
    'utf8',
  ),
);
const client = url(
  'export class ApiError extends Error { constructor(status){super();this.status=status;} } export const request=(p,o)=>globalThis.__sessionDocumentRequest(p,o);',
);
let source = await readFile(new URL('../src/apis/sessionDocuments.ts', import.meta.url), 'utf8');
source = source
  .replace("'./client'", JSON.stringify(client))
  .replace("'@/features/parent-links/sessionDocumentModel'", JSON.stringify(model));
const api = await import(url(source)),
  { ApiError } = await import(client);
test('학부모 근황·학부모 숙제·학생 숙제는 쿠키와 인증 없이 각 공개 API로 GET 조회한다', async () => {
  const calls = [];
  globalThis.__sessionDocumentRequest = async (p, o) => {
    calls.push({ p, o });
    return p.endsWith('lesson-update') ? lesson() : homework();
  };
  for (const [kind, audience, root] of [
    ['lesson-update', 'parent', 'links'],
    ['homework', 'parent', 'links'],
    ['homework', 'student', 'student-links'],
  ]) {
    const result = await api.getSessionDocument(
      'token',
      '12',
      kind,
      audience,
      new AbortController().signal,
    );
    const call = calls.at(-1);
    assert.equal(call.p, `/api/v1/${root}/token/sessions/12/${kind}`);
    assert.equal(call.o.auth, false);
    assert.equal(call.o.credentials, 'omit');
    assert.equal(call.o.method, undefined);
    assert.equal(result.kind, kind);
  }
  await assert.rejects(
    api.getSessionDocument('token', '0', 'homework', 'parent', new AbortController().signal),
  );
  await assert.rejects(
    api.getSessionDocument('token', '12', 'lesson-update', 'student', new AbortController().signal),
  );
  assert.equal(calls.length, 3);
});
test('만료·권한 없는 공개 링크는 로그인 재시도 없이 새 링크 요청 안내로 처리한다', async () => {
  for (const status of [401, 403, 404]) {
    let calls = 0;
    globalThis.__sessionDocumentRequest = async () => {
      calls++;
      throw new ApiError(status);
    };
    await assert.rejects(
      api.getSessionDocument('token', '12', 'homework', 'student', new AbortController().signal),
      /새 링크/,
    );
    assert.equal(calls, 1);
  }
});

test('학부모 근황 모델은 예전 응답에 관찰 메모가 있어도 보관하지 않는다', () => {
  const value = parseLessonUpdate({ ...lesson(), observationMemo: '선생님 비공개 관찰 메모' });
  assert.equal(Object.hasOwn(value, 'observationMemo'), false);
  assert.equal(JSON.stringify(value).includes('선생님 비공개 관찰 메모'), false);
  assert.equal(value.progress[0].endLabel, 'Unit 3');
});
