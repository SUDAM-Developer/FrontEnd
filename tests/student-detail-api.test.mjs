import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';
import {
  parseDetail,
  parseSettings,
  tuitionValue,
  positiveId,
  endSummary,
  newStudentInvite,
  receiveLabels,
} from '../src/features/student-detail/model.ts';
const detail = () => ({
  tutoringId: 7,
  status: 'ACTIVE',
  endedAt: null,
  student: { name: '실제학생', gradeLabel: '중2', subjectName: '수학' },
  cycle: { cycleNo: 2, recognizedCount: 3, settlementSessionCount: 8 },
  currentPolicy: {
    settlementSessionCount: 8,
    paymentTiming: 'POSTPAID',
    tuitionFee: 400000,
    unitPrice: 50000,
    sameDayCancelRecognized: false,
    account: { bankName: '우리', accountNumber: '1002-123-456789', accountHolder: '최수민' },
  },
  scheduledPolicy: null,
  policyHistory: [],
  textbooks: [],
  curriculum: null,
  settings: {
    parentUpdateFrequency: 'EVERY_SESSION',
    homeworkNotifyEnabled: false,
    unpaidReminderEnabled: true,
  },
  receivers: [],
  schedules: [],
  upcoming: null,
  endPreview: {
    recognizedCount: 3,
    settlementSessionCount: 8,
    unitPrice: 50000,
    paymentTiming: 'POSTPAID',
    finalAmount: 150000,
    refundableAmount: 0,
    prepaidPaid: false,
  },
});
test('학생 상세의 ID·정산·공유 설정을 검증하고 빈 교재와 null 커리큘럼을 그대로 유지한다', () => {
  const v = detail();
  assert.equal(parseDetail(v, '7'), v);
  assert.equal(v.curriculum, null);
  assert.deepEqual(v.textbooks, []);
  assert.throws(() => parseDetail(v, '8'));
  assert.throws(() => positiveId('0'));
  assert.throws(() => positiveId('7/records'));
  assert.throws(() => parseSettings({ ...v.settings, parentUpdateFrequency: 'UNKNOWN' }));
  assert.throws(() => parseDetail({ ...v, cycle: { ...v.cycle, recognizedCount: null } }, '7'));
  assert.throws(() =>
    parseDetail({ ...v, schedules: [{ dayOfWeek: 8, startTime: '18:00', endTime: '19:00' }] }, '7'),
  );
});
test('수업료는 서버 범위 안의 정수만 허용하고 종료 안내는 서버 금액을 사용한다', () => {
  assert.equal(tuitionValue('10000'), 10000);
  assert.equal(tuitionValue('10000000'), 10000000);
  for (const v of ['9999', '10000001', '1e5', '10,000', '10000.5', ''])
    assert.throws(() => tuitionValue(v));
  assert.match(endSummary(detail().endPreview), /150,000원/);
  assert.match(
    endSummary({
      ...detail().endPreview,
      paymentTiming: 'PREPAID',
      prepaidPaid: true,
      refundableAmount: 230000,
    }),
    /230,000원/,
  );
});
const url = (s) =>
  `data:text/javascript;base64,${Buffer.from(ts.transpileModule(s, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText).toString('base64')}`;
const model = url(
  await readFile(new URL('../src/features/student-detail/model.ts', import.meta.url), 'utf8'),
);
const client = url('export const request=(p,o)=>globalThis.__studentRequest(p,o);');
const phone = url(await readFile(new URL('../src/utils/phone.ts', import.meta.url), 'utf8'));
let source = await readFile(new URL('../src/apis/studentDetail.ts', import.meta.url), 'utf8');
source = source
  .replace("'./client'", JSON.stringify(client))
  .replace("'@/utils/phone'", JSON.stringify(phone))
  .replaceAll("'@/features/student-detail/model'", JSON.stringify(model));
const api = await import(url(source));
test('상세 조회·설정·다음 사이클 수업료·종료를 정확한 경로와 본문으로 전송한다', async () => {
  const calls = [];
  const signal = new AbortController().signal;
  globalThis.__studentRequest = async (p, o) => {
    calls.push({ p, o });
    if (p.endsWith('/settings')) return detail().settings;
    if (p.endsWith('/policies')) return { policyId: 19, tuitionFee: 600000, effectiveCycleNo: 3 };
    if (p.endsWith('/end'))
      return {
        tutoringId: 7,
        status: 'ENDED',
        endedAt: '2026-12-15T12:00:00',
        linkExpiresAt: null,
      };
    return detail();
  };
  await api.getStudentDetail('7', signal);
  await api.saveSharingSettings(
    '7',
    { ...detail().settings, presetType: 'THOROUGH', anyField: true },
    signal,
  );
  await api.changeTuition('7', '600000', signal);
  await api.endTutoring('7', true, signal);
  assert.deepEqual(
    calls.map((c) => c.p),
    [
      '/api/v1/tutorings/7',
      '/api/v1/tutorings/7/settings',
      '/api/v1/tutorings/7/policies',
      '/api/v1/tutorings/7/end',
    ],
  );
  assert.deepEqual(calls[1].o.body, detail().settings);
  assert.deepEqual(calls[2].o.body, { tuitionFee: 600000 });
  assert.deepEqual(calls[3].o.body, { createFinalReport: true });
  assert.ok(calls.every((c) => c.o.signal === signal));
});
test('학생 번호는 숫자만 보내고, 11자리가 아니면 요청하지 않는다', async () => {
  const calls = [];
  const signal = new AbortController().signal;
  globalThis.__studentRequest = async (p, o) => {
    calls.push({ p, o });
    return { participantId: 21 };
  };
  await api.saveStudentPhone('7', '010-1234-5678', signal);
  await assert.rejects(api.saveStudentPhone('7', '010-1234', signal));
  assert.equal(calls.length, 1);
  assert.equal(calls[0].p, '/api/v1/tutorings/7/student-phone');
  assert.equal(calls[0].o.method, 'PUT');
  assert.deepEqual(calls[0].o.body, { phone: '01012345678' });
});

test('링크 끄기는 소유 과외와 참여자 경로로 DELETE하고 잘못된 ID는 보내지 않는다', async () => {
  const calls = [];
  const signal = new AbortController().signal;
  globalThis.__studentRequest = async (p, o) => {
    calls.push({ p, o });
  };
  await api.revokeParticipantLink('7', 21, signal);
  assert.equal(calls[0].p, '/api/v1/tutorings/7/participants/21/link');
  assert.equal(calls[0].o.method, 'DELETE');
  assert.equal(calls[0].o.signal, signal);
  await assert.rejects(api.revokeParticipantLink('7', 0, signal));
  assert.equal(calls.length, 1);
});

test('학생 번호 저장은 서버 참여자 ID를 반환하고 잘못된 응답을 거부한다', async () => {
  globalThis.__studentRequest = async () => ({ participantId: 21 });
  assert.equal(await api.saveStudentPhone('7', '01012345678', new AbortController().signal), 21);
  for (const value of [null, {}, { participantId: 0 }, { participantId: '21' }]) {
    globalThis.__studentRequest = async () => value;
    await assert.rejects(api.saveStudentPhone('7', '01012345678', new AbortController().signal));
  }
});

test('신규 성인 학생만 초대하고 기존 학생·동의 대상·폐기 링크는 초대하지 않는다', () => {
  const receiver = { participantId: 21, role: 'STUDENT', receiveStatus: 'NOT_INVITED' };
  const latest = {
    ...detail(),
    student: { ...detail().student, needsGuardianConsent: false },
    receivers: [receiver],
  };
  assert.deepEqual(newStudentInvite([], latest, 21), { participantId: 21, role: 'STUDENT' });
  assert.equal(newStudentInvite([receiver], latest, 21), null);
  assert.equal(
    newStudentInvite(
      [],
      { ...latest, student: { ...latest.student, needsGuardianConsent: true } },
      21,
    ),
    null,
  );
  assert.equal(
    newStudentInvite(
      [],
      { ...latest, receivers: [{ ...receiver, receiveStatus: 'LINK_REVOKED' }] },
      21,
    ),
    null,
  );
  assert.equal(newStudentInvite([], latest, 22), null);
  assert.equal(receiveLabels.LINK_REVOKED, '링크 끔');
});

test('끈 링크 재발급은 본문 없이 POST하고 빈 성공 응답을 허용한다', async () => {
  const calls = [];
  const signal = new AbortController().signal;
  globalThis.__studentRequest = async (p, o) => {
    calls.push({ p, o });
    return undefined;
  };
  await api.reissueParticipantLink('7', 21, signal);
  assert.equal(calls[0].p, '/api/v1/tutorings/7/participants/21/link');
  assert.deepEqual(calls[0].o, { method: 'POST', signal });
  for (const [id, participantId] of [
    ['7', 0],
    ['0', 21],
    ['7', -1],
  ]) {
    await assert.rejects(api.reissueParticipantLink(id, participantId, signal));
  }
  assert.equal(calls.length, 1);
});

test('링크 재발급 실패는 성공으로 처리하지 않고 서버 오류를 전달한다', async () => {
  for (const code of ['TUTORING409_6', 'TUTORING409_2', 'TUTORING404_4']) {
    const error = Object.assign(new Error(code), { code });
    globalThis.__studentRequest = async () => {
      throw error;
    };
    await assert.rejects(
      api.reissueParticipantLink('7', 21, new AbortController().signal),
      (e) => e === error,
    );
  }
});
