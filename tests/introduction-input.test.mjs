import test from 'node:test';
import assert from 'node:assert/strict';
import {
  OTHER,
  emptyIntroductionInput,
  isIntroductionInputComplete,
  normalizeIntroductionInput,
} from '../src/features/introduction/input.ts';

const complete = () => ({
  ...emptyIntroductionInput,
  school: '이화여대 영어교육과',
  status: '재학생',
  experiences: ['학원 조교'],
  strengths: ['학교 기출 분석'],
  lessonStyles: ['내신 대비'],
  targets: ['초등'],
  fits: ['상위권 굳히기'],
});

test('필수 일곱 항목을 모두 채우면 완료입니다', () => {
  assert.equal(isIntroductionInputComplete(complete()), true);
});

test('가르칠 학생과 잘 맞는 학생도 필수입니다', () => {
  assert.equal(isIntroductionInputComplete({ ...complete(), targets: [] }), false);
  assert.equal(isIntroductionInputComplete({ ...complete(), fits: [] }), false);
});

test("'기타'를 고르면 직접 입력이 있어야 완료입니다", () => {
  const groups = [
    ['status', OTHER, 'statusOther'],
    ['experiences', [OTHER], 'experienceOther'],
    ['strengths', [OTHER], 'strengthOther'],
    ['lessonStyles', [OTHER], 'lessonStyleOther'],
    ['targets', [OTHER], 'targetOther'],
    ['fits', [OTHER], 'fitOther'],
  ];
  for (const [key, value, otherKey] of groups) {
    const input = { ...complete(), [key]: value };
    assert.equal(isIntroductionInputComplete(input), false, `${key} 비어 있음`);
    assert.equal(
      isIntroductionInputComplete({ ...input, [otherKey]: '   ' }),
      false,
      `${key} 공백`,
    );
    assert.equal(
      isIntroductionInputComplete({ ...input, [otherKey]: '직접' }),
      true,
      `${key} 입력`,
    );
  }
});

test("정리할 때 앞뒤 공백을 지우고 '기타'가 아닌 묶음의 직접 입력은 비웁니다", () => {
  const result = normalizeIntroductionInput({
    ...complete(),
    school: '  이화여대  ',
    achievement: ' 성과 ',
    status: OTHER,
    statusOther: '  대학원생 ',
    targetOther: '남아 있던 글',
  });
  assert.equal(result.school, '이화여대');
  assert.equal(result.achievement, '성과');
  assert.equal(result.statusOther, '대학원생');
  assert.equal(result.targetOther, '');
});
