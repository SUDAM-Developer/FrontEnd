import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';
const url = (source) =>
  `data:text/javascript;base64,${Buffer.from(ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText).toString('base64')}`;
const sessionUrl = url(await readFile(new URL('../src/apis/session.ts', import.meta.url), 'utf8'));
const session = await import(sessionUrl);
const source = (
  await readFile(new URL('../src/features/lesson-api/recovery.ts', import.meta.url), 'utf8')
).replace("'../../apis/session'", JSON.stringify(sessionUrl));
const recovery = await import(url(source));
test('같은 수업의 화면 재진입은 저장된 회차·보강 요청 ID를 복원한다', () => {
  const key = recovery.lessonKey(7, { sessionId: 92 });
  recovery.saveRecovery(key, { sessionId: 92, makeupRequestId: 101 });
  assert.deepEqual(recovery.readRecovery(recovery.lessonKey(7, { sessionId: 92 })), {
    sessionId: 92,
    makeupRequestId: 101,
  });
  assert.equal(recovery.readRecovery(recovery.lessonKey(8, { sessionId: 92 })), undefined);
});
test('저장 결과가 불명확한 요청은 재진입해도 차단하고 성공 응답이 있으면 해제한다', () => {
  recovery.markUncertain('makeup:7');
  assert.equal(recovery.isUncertain('makeup:7'), true);
  recovery.saveRecovery('makeup:7', 101);
  assert.equal(recovery.isUncertain('makeup:7'), false);
});
test('로그아웃은 이전 계정의 완료 응답과 재전송 차단 상태를 제거한다', () => {
  recovery.saveRecovery('record:7', { sessionId: 92 });
  recovery.markUncertain('makeup:7');
  session.updateSession(null);
  assert.equal(recovery.readRecovery('record:7'), undefined);
  assert.equal(recovery.isUncertain('makeup:7'), false);
});
