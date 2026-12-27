import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';
import { textbookInput } from '../src/features/lesson-api/model.ts';
const url = (s) =>
  `data:text/javascript;base64,${Buffer.from(ts.transpileModule(s, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText).toString('base64')}`;
const model = url(
  await readFile(new URL('../src/features/lesson-api/model.ts', import.meta.url), 'utf8'),
);
const client = url('export const request=(p,o)=>globalThis.__lessonTextbookRequest(p,o);');
let source = await readFile(new URL('../src/apis/lessons.ts', import.meta.url), 'utf8');
source = source
  .replace("'./client'", JSON.stringify(client))
  .replaceAll("'@/features/lesson-api/model'", JSON.stringify(model));
const api = await import(url(source));
test('기록 화면 교재 입력은 서버 단위와 숫자 시작 진도로 변환하고 부적합한 입력은 막는다', () => {
  assert.deepEqual(
    textbookInput({ name: ' 교재 ', unit: 'Unit', previousProgress: '3', suggestions: [] }),
    { name: '교재', progressUnit: 'UNIT', startPosition: 3 },
  );
  assert.deepEqual(textbookInput({ name: '교재', unit: '강', suggestions: [] }), {
    name: '교재',
    progressUnit: 'CUSTOM',
    customUnitLabel: '강',
  });
  for (const patch of [
    { name: '' },
    { unit: '너무긴직접단위' },
    { previousProgress: '2강' },
    { previousProgress: '-1' },
    { previousProgress: '2147483648' },
  ])
    assert.throws(() => textbookInput({ name: '교재', unit: 'Unit', suggestions: [], ...patch }));
});
test('교재는 한 번만 POST하고 서버가 발급한 양의 ID만 사용한다', async () => {
  const calls = [];
  globalThis.__lessonTextbookRequest = async (p, o) => {
    calls.push({ p, o });
    return { textbookId: 19 };
  };
  const signal = new AbortController().signal,
    body = textbookInput({ name: '교재', unit: '단원', suggestions: [] });
  assert.equal(await api.addLessonTextbook(7, body, signal), 19);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].p, '/api/v1/tutorings/7/textbooks');
  assert.equal(calls[0].o.method, 'POST');
  assert.deepEqual(calls[0].o.body, body);
  globalThis.__lessonTextbookRequest = async () => ({ textbookId: 0 });
  await assert.rejects(api.addLessonTextbook(7, body, signal), /교재 정보/);
  let attempts = 0;
  globalThis.__lessonTextbookRequest = async () => {
    attempts++;
    throw new Error('응답 유실');
  };
  await assert.rejects(api.addLessonTextbook(7, body, signal));
  assert.equal(attempts, 1);
});
