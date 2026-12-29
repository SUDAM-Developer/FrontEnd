import test from 'node:test';
import assert from 'node:assert/strict';
import { shareMessage } from '../src/features/sharing/message.ts';
const report = () => ({
  shareId: 501,
  url: 'https://sudam.app/l/link-token/reports/9',
  title: '정산 리포트',
  description: '서버가 만든 설명',
  buttonTitle: '링크로 보기',
});
test('서버 링크와 제목·설명·공유 ID로 2:1 리포트 피드를 만든다', () => {
  const s = report();
  const m = shareMessage(s, 'SETTLEMENT_REPORT', 'https://sudam.app');
  assert.equal(m.objectType, 'feed');
  assert.equal(m.content.imageUrl, 'https://sudam.app/share-thumbnails/report.png');
  assert.equal(m.content.imageWidth / m.content.imageHeight, 2);
  assert.equal(m.content.description, s.description);
  assert.equal(m.buttons[0].link.webUrl, s.url);
  assert.deepEqual(m.serverCallbackArgs, { shareId: '501' });
});
test('보강 링크는 보강 ID 경로를 유지하고 숙제·근황은 본문용으로 버튼을 만들지 않는다', () => {
  const s = report();
  s.url = 'https://sudam.app/l/token/makeup-requests/101';
  assert.equal(
    shareMessage(s, 'MAKEUP', 'https://sudam.app').content.imageUrl,
    'https://sudam.app/share-thumbnails/dayoff.png',
  );
  s.url = 'https://sudam.app/l/token/sessions/12/homework';
  s.buttonTitle = null;
  assert.deepEqual(shareMessage(s, 'HOMEWORK', 'https://sudam.app').buttons, []);
  s.url = 'https://sudam.app/l/token/sessions/12/lesson-update';
  const m = shareMessage(s, 'LESSON_UPDATE', 'https://sudam.app');
  assert.equal(m.content.imageWidth, 320);
  assert.equal(m.content.imageHeight, 320);
});
test('수업 시간 변경은 카드 링크만 두고 버튼을 만들지 않는다', () => {
  const s = { ...report(), url: 'https://sudam.app/l/token', buttonTitle: '일정 보기' };
  const m = shareMessage(s, 'TIME_CHANGE', 'https://sudam.app');
  assert.deepEqual(m.buttons, []);
  assert.equal(m.content.link.webUrl, s.url);
});
test('다른 호스트·HTTP·잘못된 종류 경로·미준비 문서는 SDK 호출 전에 차단한다', () => {
  for (const url of [
    'https://elsewhere.example/l/token/reports/9',
    'http://sudam.app/l/token/reports/9',
    'https://sudam.app/login',
    'https://user:password@sudam.app/l/token/reports/9',
  ])
    assert.throws(() =>
      shareMessage({ ...report(), url }, 'SETTLEMENT_REPORT', 'https://sudam.app'),
    );
  for (const kind of ['INVITE', 'INVITE_RESEND', 'PAYMENT_RESEND'])
    assert.throws(() => shareMessage(report(), kind, 'https://sudam.app'));
  assert.throws(() =>
    shareMessage({ ...report(), shareId: 0 }, 'SETTLEMENT_REPORT', 'https://sudam.app'),
  );
});
test('초대·첫 교육비·입금 재안내의 실제 공개 문서 링크를 피드 버튼에 연결한다', () => {
  for (const kind of ['INVITE', 'INVITE_RESEND']) {
    const s = {
      ...report(),
      url: 'https://sudam.app/l/parent-token',
      buttonTitle: '수업계획서 보기',
    };
    assert.equal(shareMessage(s, kind, 'https://sudam.app').buttons[0].link.webUrl, s.url);
  }
  for (const kind of ['FIRST_INVOICE', 'PAYMENT_RESEND']) {
    const s = {
      ...report(),
      url: 'https://sudam.app/l/parent-token/invoices/4',
      buttonTitle: '교육비 보기',
    };
    assert.equal(shareMessage(s, kind, 'https://sudam.app').buttons[0].link.webUrl, s.url);
    assert.throws(() =>
      shareMessage({ ...s, url: 'https://sudam.app/l/parent-token' }, kind, 'https://sudam.app'),
    );
  }
});

test('근황과 숙제 공유는 해당 회차 공개 문서로만 연결하고 과외 안내 루트로 보내지 않는다', () => {
  for (const kind of ['LESSON_UPDATE', 'HOMEWORK'])
    assert.throws(() =>
      shareMessage({ ...report(), url: 'https://sudam.app/l/token' }, kind, 'https://sudam.app'),
    );
  const url = 'https://sudam.app/s/student-token/sessions/12/homework';
  assert.equal(
    shareMessage({ ...report(), url, buttonTitle: '숙제 보기' }, 'HOMEWORK', 'https://sudam.app')
      .buttons[0].link.webUrl,
    url,
  );
  assert.throws(() => shareMessage({ ...report(), url }, 'LESSON_UPDATE', 'https://sudam.app'));
});

test('실제 리포트 상세 값으로 피드 B형 헤더·3행 요약 및 공개 링크를 구성한다', () => {
  const s = report();
  const summary = {
    studentName: '박지후',
    completedSessions: 7,
    totalSessions: 8,
    homeworkRate: 93,
    fee: { total: 350000, paymentTiming: 'PREPAID', settlementSessionCount: 6 },
  };
  const m = shareMessage(s, 'SETTLEMENT_REPORT', 'https://sudam.app', summary);
  assert.equal(m.itemContent.profileText, '8회차 정산 리포트');
  assert.equal(m.content.title, '박지후 학생의 정산 리포트와\n다음 6회차 교육비 안내예요.');
  assert.deepEqual(m.itemContent.items, [
    { item: '수업', itemOp: '7/8회' },
    { item: '숙제 수행률', itemOp: '93%' },
  ]);
  assert.equal(m.itemContent.sum, '다음 교육비');
  assert.equal(m.itemContent.sumOp, '350,000원');
  assert.ok(m.itemContent.sum.length <= 6);
  assert.equal(m.content.description, undefined);
  assert.equal(m.buttons[0].link.webUrl, s.url);
  assert.deepEqual(m.serverCallbackArgs, { shareId: '501' });
});

test('미평가와 청구 없음은 임의 수치 또는 입금 안내를 추가하지 않는다', () => {
  const m = shareMessage(report(), 'SETTLEMENT_REPORT', 'https://sudam.app', {
    studentName: '학생',
    completedSessions: 0,
    totalSessions: 4,
    homeworkRate: null,
    fee: null,
  });
  assert.equal(m.content.title, '학생 학생의 정산 리포트예요.');
  assert.deepEqual(m.itemContent.items, [
    { item: '수업', itemOp: '0/4회' },
    { item: '숙제 수행률', itemOp: '미평가' },
  ]);
});

test('첫 교육비와 입금 안내 재발송은 별도 deposit 썸네일을 사용한다', () => {
  for (const kind of ['FIRST_INVOICE', 'PAYMENT_RESEND']) {
    const s = { ...report(), url: 'https://sudam.app/l/parent-token/invoices/4' };
    assert.equal(
      shareMessage(s, kind, 'https://sudam.app').content.imageUrl,
      'https://sudam.app/share-thumbnails/deposit.png',
    );
  }
});

test('입금 안내는 미리보기와 동일하게 실제 청구액과 미입금액을 전송한다', () => {
  const s = {
    ...report(),
    url: 'https://sudam.app/l/token/invoices/4',
    buttonTitle: '교육비 보기',
  };
  const m = shareMessage(s, 'PAYMENT_RESEND', 'https://sudam.app', undefined, {
    studentName: '박지후',
    billedAmount: 360000,
    remainingAmount: 240000,
  });
  assert.equal(m.content.title, '박지후 학생 교육비 안내');
  assert.equal(m.content.description, '교육비 360,000원');
  assert.equal(m.itemContent.profileText, '교육비 안내');
  assert.deepEqual(m.itemContent.items, [{ item: '미입금', itemOp: '240,000원' }]);
  assert.equal(m.itemContent.sum, undefined);
  assert.deepEqual(m.serverCallbackArgs, { shareId: '501' });
  assert.equal(m.buttons[0].title, '교육비 보기');
  assert.equal(m.buttons[0].link.mobileWebUrl, s.url);
});

test('후불 교육비는 다음 회차로 잘못 안내하지 않고 요약 제목 6자 제한을 지킨다', () => {
  const m = shareMessage(report(), 'SETTLEMENT_REPORT', 'https://sudam.app', {
    studentName: '홍길동',
    completedSessions: 8,
    totalSessions: 8,
    homeworkRate: 90,
    fee: { total: 360000, paymentTiming: 'POSTPAID', settlementSessionCount: 8 },
  });
  assert.equal(m.itemContent.sum, '교육비');
  assert.equal(m.content.title, '홍길동 학생의 정산 리포트와\n교육비 안내예요.');
  assert.ok(m.itemContent.sum.length <= 6);
});
