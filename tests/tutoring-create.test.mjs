import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildTutoringRequest,
  formatClock,
  validSchedule,
} from '../src/features/tutoring/createModel.ts';
const draft = () => ({
  operation: {
    reportFrequency: 'EVERY_LESSON',
    settlementSessionCount: 8,
    paymentTiming: 'PREPAID',
    homeworkReminder: true,
  },
  student: {
    name: '테스트',
    grade: '고1',
    otherGrade: '',
    subjects: ['영어', '수학'],
    otherSubject: '',
  },
  textbook: {
    title: '교재',
    unit: 'Unit',
    otherUnit: '',
    currentProgress: '3',
    schedules: [{ dayOfWeek: 1, startTime: '18:00', endTime: '19:30' }],
  },
  settlement: {
    count: 8,
    timing: 'PREPAID',
    fee: '360000',
    bank: { code: '020', name: '우리은행' },
    otherBankName: '',
    accountNumber: '1002-1234-56789',
    holder: '예금주',
  },
});
const parents = [{ phone: '010-1234-5678', title: '어머님' }];
test('실제 입력값과 은행 코드를 서버 생성 규격으로 변환한다', () => {
  const r = buildTutoringRequest(draft(), parents, '');
  assert.deepEqual(r.student.subjects, ['ENGLISH', 'MATH']);
  assert.equal(r.student.gradeLevel, 10);
  assert.equal(r.textbooks[0].progressUnit, 'UNIT');
  assert.equal(r.textbooks[0].startPosition, 3);
  assert.equal(r.account.bankCode, '020');
  assert.equal(r.account.accountNumber, '1002123456789');
  assert.equal(r.policy.tuitionFee, 360000);
  assert.equal(r.settings.parentUpdateFrequency, 'EVERY_SESSION');
  assert.deepEqual(r.invite.parents, [{ phone: '01012345678', label: 'MOTHER' }]);
  assert.equal('studentPhone' in r.invite, false);
});
test('기타 입력·선택하지 않은 호칭·운영 방식 건너뛰기를 처리한다', () => {
  const d = draft();
  d.operation = null;
  d.student.grade = '기타';
  d.student.otherGrade = '성인';
  d.student.subjects = ['기타'];
  d.student.otherSubject = '논술';
  d.textbook.unit = '기타';
  d.textbook.otherUnit = '강';
  d.settlement.bank = { code: null, name: '기타' };
  d.settlement.otherBankName = '직접은행';
  const r = buildTutoringRequest(
    d,
    [
      { phone: '01012345678', title: null },
      { phone: '', title: null },
    ],
    '01098765432',
  );
  assert.deepEqual(r.preset, { skipped: true });
  assert.equal(r.student.gradeLevel, 0);
  assert.equal(r.student.subjectOther, '논술');
  assert.equal(r.textbooks[0].customUnitLabel, '강');
  assert.equal('bankCode' in r.account, false);
  assert.equal(r.account.bankName, '직접은행');
  assert.equal('label' in r.invite.parents[0], false);
});
test('필수 단계 누락·잘못된 시간·문자 진도·중복 요일을 요청 전에 차단한다', () => {
  for (const change of [
    (d) => (d.student = null),
    (d) => (d.textbook.schedules = []),
    (d) => (d.textbook.schedules[0].endTime = '17:00'),
    (d) => (d.textbook.currentProgress = 'Unit 3'),
    (d) => d.textbook.schedules.push({ ...d.textbook.schedules[0] }),
    (d) => (d.settlement.fee = '0'),
  ]) {
    const d = draft();
    change(d);
    assert.throws(() => buildTutoringRequest(d, parents, ''));
  }
  assert.equal(validSchedule({ dayOfWeek: 1, startTime: '25:00', endTime: '26:00' }), false);
  assert.equal(validSchedule({ dayOfWeek: 0, startTime: '10:00', endTime: '11:00' }), false);
});

test('이전 저장값의 0초는 분 단위로 보내고 실제 초 단위 값은 거절한다', () => {
  const d = draft();
  d.textbook.schedules = [{ dayOfWeek: 1, startTime: '18:00:00', endTime: '19:30:00' }];
  const result = buildTutoringRequest(d, parents, '');
  assert.deepEqual(result.schedules, [{ dayOfWeek: 1, startTime: '18:00', endTime: '19:30' }]);
  assert.equal(d.textbook.schedules[0].startTime, '18:00:00');
  d.textbook.schedules[0].startTime = '18:00:30';
  assert.throws(() => buildTutoringRequest(d, parents, ''));
});
test('추가한 교재를 첫 교재 뒤에 담고, 5권을 넘거나 이름이 비면 차단한다', () => {
  const d = draft();
  d.textbook.extraBooks = [{ name: ' 추가 교재 ', progressUnit: 'CUSTOM', customUnitLabel: '강' }];
  const r = buildTutoringRequest(d, parents, '');
  assert.equal(r.textbooks.length, 2);
  assert.deepEqual(r.textbooks[1], {
    name: '추가 교재',
    progressUnit: 'CUSTOM',
    customUnitLabel: '강',
  });
  d.textbook.extraBooks = Array(5).fill({ name: '교재', progressUnit: 'UNIT' });
  assert.throws(() => buildTutoringRequest(d, parents, ''));
  d.textbook.extraBooks = [{ name: ' ', progressUnit: 'UNIT' }];
  assert.throws(() => buildTutoringRequest(d, parents, ''));
});

test('시각은 숫자만 쳐도 콜론이 붙고, 지울 때는 다시 붙이지 않는다', () => {
  const type = (keys, value = '') => [...keys].reduce((v, k) => formatClock(v, v + k), value);
  assert.equal(type('13'), '13:');
  assert.equal(type('1330'), '13:30');
  assert.equal(type('13:30'), '13:30');
  assert.equal(type('930'), '09:30');
  assert.equal(type('9:30'), '09:30');
  assert.equal(type('13305'), '13:30');
  assert.equal(formatClock('', '1800'), '18:00');
  assert.equal(formatClock('13:', '13'), '13');
  assert.equal(formatClock('13', '1'), '1');
  assert.equal(formatClock('13:30', '1:30'), '1:30');
});
