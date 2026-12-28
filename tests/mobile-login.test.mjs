import test from 'node:test';
import assert from 'node:assert/strict';
import { loginDestination } from '../src/features/auth/loginDestination.ts';
import { loginNoticeMessage } from '../src/features/auth/loginNotice.ts';
test('가입 전·프로필 입력 전·기존 계정의 확인된 상태로만 이동한다', () => {
  assert.equal(loginDestination({ status: 'TERMS_REQUIRED' }), '/terms');
  assert.equal(loginDestination({ status: 'PROFILE_REQUIRED' }), '/profile');
  assert.equal(loginDestination({ status: 'ACTIVE' }), '/home');
  for (const value of [null, {}, { status: 'UNKNOWN' }])
    assert.throws(() => loginDestination(value));
});
test('카카오 필수 동의 거부를 일반 로그인 오류와 구분한다', () => {
  assert.match(loginNoticeMessage('consent-required'), /필수 동의/);
  assert.equal(loginNoticeMessage('failed'), '로그인하지 못했어요');
  assert.equal(loginNoticeMessage('withdrawn'), null);
});

test('로그아웃은 기기 알림을 먼저 정리하고 서버 종료 실패에도 메모리 토큰을 비운다', async () => {
  const { readFile } = await import('node:fs/promises');
  const { default: ts } = await import('typescript');
  const { default: vm } = await import('node:vm');
  const source = ts.transpileModule(
    await readFile(new URL('../src/apis/auth.ts', import.meta.url), 'utf8'),
    { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } },
  ).outputText;
  for (const failLogout of [true, false]) {
    const calls = [],
      exports = {};
    vm.runInNewContext(source, {
      exports,
      require: (name) =>
        name.includes('teacherPush')
          ? {
              releaseTeacherPush: async () => {
                calls.push('push');
                throw new Error('알림 해제 실패');
              },
            }
          : name.includes('/config/api')
            ? { API_URL: 'https://local.test' }
            : {
                request: async () => {
                  calls.push('logout');
                  if (failLogout) throw new Error('종료 실패');
                },
                setAccessToken: (value) => {
                  assert.equal(value, null);
                  calls.push('clear');
                },
              },
    });
    if (failLogout) await assert.rejects(exports.logout(), /종료 실패/);
    else await exports.logout();
    assert.deepEqual(calls, ['push', 'logout', 'clear']);
  }
});
