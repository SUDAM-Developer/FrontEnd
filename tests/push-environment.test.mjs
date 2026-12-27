import test from 'node:test';
import assert from 'node:assert/strict';
import { teacherPushEnvironmentMessage } from '../src/features/home/pushEnvironment.ts';
const browser = {
  secure: true,
  userAgent: 'Chrome',
  platform: 'MacIntel',
  maxTouchPoints: 0,
  standalone: false,
  notification: true,
  serviceWorker: true,
  pushManager: true,
};
test('iPhone과 데스크톱 UA를 쓰는 iPad 브라우저에는 홈 화면 추가를 안내한다', () => {
  assert.match(
    teacherPushEnvironmentMessage({ ...browser, userAgent: 'iPhone', notification: false }),
    /Safari.*홈 화면/,
  );
  assert.match(teacherPushEnvironmentMessage({ ...browser, maxTouchPoints: 5 }), /홈 화면/);
});
test('홈 화면 앱과 지원 브라우저만 알림 권한 요청을 진행한다', () => {
  assert.equal(
    teacherPushEnvironmentMessage({ ...browser, userAgent: 'iPhone', standalone: true }),
    null,
  );
  assert.equal(teacherPushEnvironmentMessage(browser), null);
  assert.match(teacherPushEnvironmentMessage({ ...browser, secure: false }), /보안 연결/);
  assert.match(
    teacherPushEnvironmentMessage({ ...browser, pushManager: false }),
    /지원하는 브라우저/,
  );
});
