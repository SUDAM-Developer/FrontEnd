import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseParentMakeup,
  makeupPhase,
  parentDateLabel,
  validAnswer,
  confirmedMakeupNotice,
} from '../src/features/parent-links/makeupModel.ts';
const response = () => ({
  canceledDate: '2026-10-02',
  status: 'SENT',
  candidates: [
    { index: 2, date: '2026-10-26', startTime: '14:00:00', isExpired: false },
    { index: 0, date: '2026-10-25', startTime: '14:00', isExpired: true },
  ],
});
test('보강 후보는 표시 순서 대신 서버 인덱스를 보존하고 만료 여부를 서버 값으로 판단한다', () => {
  const value = parseParentMakeup(response());
  assert.equal(value.candidates[0].index, 2);
  assert.equal(value.candidates[0].startTime, '14:00');
  assert.equal(makeupPhase(value), 'choices');
  value.candidates.forEach((item) => (item.isExpired = true));
  assert.equal(makeupPhase(value), 'expired');
});
test('이미 답변한 상태는 후보의 만료보다 우선하며 재요청 가능한 만료 화면으로 바뀌지 않는다', () => {
  const value = parseParentMakeup(response());
  value.candidates.forEach((item) => (item.isExpired = true));
  assert.equal(makeupPhase({ ...value, status: 'SELECTED' }), 'confirmed');
  assert.equal(makeupPhase({ ...value, status: 'OTHER_DATE_REQUESTED' }), 'other-requested');
});
test('잘못된 성공 응답을 정상 후보나 빈 목록으로 바꾸지 않는다', () => {
  for (const change of [
    { status: 'UNKNOWN' },
    { canceledDate: '2026-02-30' },
    { candidates: [] },
    { candidates: [{ ...response().candidates[0], index: 3 }] },
    { candidates: [{ ...response().candidates[0], startTime: '25:10' }] },
    { candidates: [{ ...response().candidates[0], isExpired: undefined }] },
    { candidates: [response().candidates[0], response().candidates[0]] },
  ]) {
    assert.throws(() => parseParentMakeup({ ...response(), ...change }));
  }
});
test('다른 날짜 요청에는 후보 인덱스가 필요 없고 후보 답변은 0~2 정수만 허용한다', () => {
  assert.ok(validAnswer({ choice: 'OTHER_DATE' }));
  assert.ok(validAnswer({ choice: 'CANDIDATE', candidateIndex: 0 }));
  for (const index of [-1, 3, 0.5, undefined])
    assert.equal(validAnswer({ choice: 'CANDIDATE', candidateIndex: index }), false);
});
test('요일은 고정 문구 대신 날짜에서 시간대 영향 없이 계산한다', () => {
  assert.equal(parentDateLabel('2026-10-26'), '10/26 (월)');
  assert.equal(parentDateLabel('2026-10-02', true), '10월 2일 (금)');
});

test('확정 시각은 서버의 최신 값으로 표시하고 후보 시각으로 추측하지 않는다', () => {
  const data = parseParentMakeup({
    ...response(),
    status: 'SELECTED',
    selectedDate: '2026-12-30',
    selectedStartTime: '18:10',
  });
  assert.equal(confirmedMakeupNotice(data, true).title, '보강 일정이 확정되었어요');
  assert.equal(confirmedMakeupNotice(data).title, '이미 일정이 확정되었어요');
  assert.equal(confirmedMakeupNotice(data).description, '12월 30일 (수) 18:10');
  const changed = parseParentMakeup({
    ...data,
    selectedDate: '2026-12-31',
    selectedStartTime: '19:00',
  });
  assert.equal(confirmedMakeupNotice(changed).description, '12월 31일 (목) 19:00');
  const canceled = parseParentMakeup({ ...data, selectedDate: null, selectedStartTime: null });
  assert.equal(canceled.selectedDate, null);
  assert.ok(!confirmedMakeupNotice(canceled).description.includes('10/26'));
});

test('확정 날짜와 시간의 잘못된 값·한쪽만 있는 응답은 거부한다', () => {
  for (const fields of [
    { selectedDate: '2026-02-30', selectedStartTime: '18:00' },
    { selectedDate: '2026-12-30', selectedStartTime: '25:00' },
    { selectedDate: '2026-12-30', selectedStartTime: null },
  ])
    assert.throws(() => parseParentMakeup({ ...response(), status: 'SELECTED', ...fields }));
});
