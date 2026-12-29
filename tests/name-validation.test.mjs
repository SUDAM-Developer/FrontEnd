import test from 'node:test';
import assert from 'node:assert/strict';
import { isValidProfileName, profileNameError } from '../src/features/profile/profile.ts';
import { matchingFieldError } from '../src/features/tutoring/fieldErrors.ts';

test('프로필은 공백 없는 한글·영문 2~10자만 허용한다', () => {
  for (const value of ['김수민', 'SuMin', '김Su', '가나', 'A'.repeat(10)])
    assert.equal(isValidProfileName(value), true);
  for (const value of [
    '',
    '가',
    'A'.repeat(11),
    ' 김수민',
    '김수민 ',
    '김 수민',
    '홍1',
    '🙂김',
    '김!수',
    'ㄱㄴ',
    'Émile',
  ])
    assert.equal(isValidProfileName(value), false);
  assert.match(profileNameError('김🙂'), /한글과 영문/);
  assert.match(profileNameError('김 수'), /한글과 영문/);
  assert.match(profileNameError('가'), /2~10자/);
  assert.equal(profileNameError('김수민'), undefined);
});

test('필드 오류는 실패한 값에만 표시하고 다른 필드·수정한 값에는 남기지 않는다', () => {
  const errors = {
    studentName: { value: '학생🙂', message: '학생 이름에 이모지를 사용할 수 없어요.' },
    holder: { value: '예금주🙂', message: '예금주에 이모지를 사용할 수 없어요.' },
  };
  assert.equal(matchingFieldError(errors, 'studentName', '학생🙂'), errors.studentName.message);
  assert.equal(matchingFieldError(errors, 'holder', '예금주🙂'), errors.holder.message);
  assert.equal(matchingFieldError(errors, 'studentName', '학생'), undefined);
  assert.equal(matchingFieldError(errors, 'holder', '학생🙂'), undefined);
  assert.equal(matchingFieldError(undefined, 'holder', '예금주'), undefined);
});
