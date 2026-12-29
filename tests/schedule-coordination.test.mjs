import { test } from 'node:test';
import assert from 'node:assert/strict';
import { coordinationBlockReasons } from '../src/features/schedule/coordinationModel.ts';
import {
  candidateError,
  candidateTimeMessage,
  candidateDateMessage,
} from '../src/features/makeup/dateTime.ts';

test('pending invite still allows same-day time-change request', () => {
  const reasons = coordinationBlockReasons({
    parentAccepted: false,
    hasRecipient: true,
    canChangeTime: true,
  });
  assert.ok(reasons.makeup);
  assert.equal(reasons.time, null);
});
test('missing or unverified recipient and unsupported lessons explain blocked actions', () => {
  for (const hasRecipient of [false, null, undefined])
    assert.ok(
      coordinationBlockReasons({ parentAccepted: false, hasRecipient, canChangeTime: true }).time,
    );
  assert.ok(
    coordinationBlockReasons({ parentAccepted: true, hasRecipient: true, canChangeTime: false })
      .time,
  );
  assert.deepEqual(
    coordinationBlockReasons({ parentAccepted: true, hasRecipient: true, canChangeTime: true }),
    { makeup: null, time: null },
  );
});
test('candidate submit enforces future dates and 30-minute intervals 09:00–22:00', () => {
  const candidate = (time, date = '2026.12.31') => ({ id: '1', date, time });
  for (const time of ['08:30', '22:30', '20:15'])
    assert.equal(candidateError([candidate(time)], '2026-12-30'), candidateTimeMessage);
  for (const time of ['09:00', '22:00', '20:30'])
    assert.equal(candidateError([candidate(time)], '2026-12-30'), '');
  assert.equal(
    candidateError([candidate('20:00', '2026.12.30')], '2026-12-30'),
    candidateDateMessage,
  );
  assert.match(candidateError([candidate('20:00'), candidate('20:00')]), /중복/);
});
