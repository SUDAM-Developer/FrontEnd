import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';
import {
  supportedRecordStatuses,
  recordsOf,
  formatRecordTime,
} from '../src/features/settings/sentRecords.ts';
const url = (source) =>
  `data:text/javascript;base64,${Buffer.from(ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText).toString('base64')}`;
let source = await readFile(
  new URL('../src/features/settings/apiData.ts', import.meta.url),
  'utf8',
);
source = source
  .replace(
    "'@/apis/client'",
    JSON.stringify(url('export const request=(p,o)=>globalThis.__settingsRequest(p,o);')),
  )
  .replace(
    "'@/apis/payments'",
    JSON.stringify(url('export const getPaymentHistory=s=>globalThis.__settingsPayments(s);')),
  )
  .replace(
    "'@/features/settings/withdrawalCheck'",
    JSON.stringify(new URL('../src/features/settings/withdrawalCheck.ts', import.meta.url).href),
  );
const api = await import(url(source));
const settings = (status, nextBillingOn = '2027-02-01', hasPendingRequest = false) => ({
  profile: { name: '서버선생님', subjects: [{ code: 'MATH', name: '수학' }] },
  intro: { status: 'UNLOCKED', unlockedAt: '2026-12-01T10:00:00' },
  curriculumPass: {
    items: [],
    availableCount: 0,
    nearestExpiresAt: null,
    hasPendingRequest: false,
  },
  subscription: { status, nextBillingOn, hasPendingRequest },
  notification: { pushEnabled: false },
});
test('설정 구독은 남은 결제일이 아닌 실제 상태로 표시한다', () => {
  for (const [status, expected] of [
    ['NONE', '학생 1명 무료'],
    ['ACTIVE', '이용 중'],
    ['GRACE', '갱신 필요'],
    ['EXPIRED', '만료'],
    ['UNKNOWN', '-'],
  ])
    for (const date of [null, '2027-02-01'])
      assert.equal(api.toSettingsView(settings(status, date)).subscriptionLabel, expected);
  assert.equal(api.toSettingsView(settings('EXPIRED', null, true)).subscriptionLabel, '승인 대기');
});
test('입금 내역 요약은 승인 대기 건수와 대기가 없을 때 전체 건수를 표시한다', async () => {
  const signal = new AbortController().signal;
  globalThis.__settingsPayments = async (s) => {
    assert.equal(s, signal);
    return [
      {
        product: 'BUNDLE',
        productName: '소개서 전문',
        status: 'REJECTED',
        requestedAt: '2026-12-10T10:00:00',
      },
      {
        product: 'SUBSCRIPTION',
        productName: '월 구독',
        status: 'APPROVED',
        requestedAt: '2026-12-11T10:00:00',
      },
      {
        product: 'BUNDLE',
        productName: '소개서 전문',
        status: 'PENDING',
        requestedAt: '2026-12-12T10:00:00',
      },
    ];
  };
  assert.equal(await api.loadDepositLabel(signal), '승인 대기 1건');
  globalThis.__settingsPayments = async () => [];
  assert.equal(await api.loadDepositLabel(signal), '0건');
  globalThis.__settingsPayments = async () => [{ status: 'APPROVED' }, { status: 'REJECTED' }];
  assert.equal(await api.loadDepositLabel(signal), '2건');
});
test('발송 기록은 지원하는 세 탭의 모든 페이지를 조회하고 날짜를 한국 시각으로 정렬한다', async () => {
  const signal = new AbortController().signal,
    calls = [];
  const item = (id) => ({
    shareId: id,
    kind: 'HOMEWORK',
    studentName: '서버학생',
    recipientRole: 'STUDENT',
    recipientLabel: null,
    channel: 'KAKAO_SHARE',
    sharedAt: `2026-12-28T${id === 1 ? '09' : '18'}:00:00`,
  });
  globalThis.__settingsRequest = async (path, options) => {
    assert.equal(options.signal, signal);
    calls.push(path);
    const p = new URL(path, 'https://local.test');
    const tab = p.searchParams.get('tab'),
      page = Number(p.searchParams.get('page'));
    return {
      items: tab === 'SENT' ? [item(page + 1)] : [item(3)],
      page,
      hasNext: tab === 'SENT' && page === 0,
    };
  };
  const result = await api.loadSentRecords(signal);
  assert.deepEqual(supportedRecordStatuses, ['sent', 'viewed', 'unsent']);
  assert.equal(calls.length, 4);
  assert.ok(calls.every((p) => !p.includes('SCHEDULED')));
  assert.deepEqual(
    recordsOf(result, 'sent').map((v) => v.id),
    ['SENT:2', 'SENT:1'],
  );
  assert.equal(result.find((v) => v.id === 'CONFIRMED:3').status, 'viewed');
  assert.equal(
    formatRecordTime('2026-12-28T09:00:00', new Date('2026-12-28T01:00:00Z')),
    '오늘 오전 9:00',
  );
  globalThis.__settingsRequest = async () => ({
    items: [{ ...item(1), recipientRole: 'UNKNOWN' }],
    page: 0,
    hasNext: false,
  });
  await assert.rejects(api.loadSentRecords(signal), /항목/);
  globalThis.__settingsRequest = async () => {
    throw new TypeError('네트워크 오류');
  };
  await assert.rejects(api.loadSentRecords(signal), /네트워크/);
});

test('설정의 발송 건수는 목록 전체 대신 보냄·확인함 페이지 집계만 더한다', async () => {
  const calls = [];
  const signal = new AbortController().signal;
  globalThis.__settingsRequest = async (path, options) => {
    calls.push({ path, options });
    assert.ok(path.endsWith('&page=0&size=1'));
    return { totalCount: path.includes('tab=SENT') ? 123 : 45 };
  };
  try {
    assert.equal(await api.loadSentCount(signal), 168);
    assert.equal(calls.length, 2);
    assert.ok(calls.every((c) => c.options.signal === signal && !c.path.includes('NOT_SENT')));
    globalThis.__settingsRequest = async () => ({ totalCount: -1 });
    await assert.rejects(api.loadSentCount(signal), /건수/);
    globalThis.__settingsRequest = async () => ({ totalCount: '0' });
    await assert.rejects(api.loadSentCount(signal), /건수/);
  } finally {
    delete globalThis.__settingsRequest;
  }
});
