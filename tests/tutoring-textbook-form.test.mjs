import test from 'node:test';
import assert from 'node:assert/strict';
import {
  textbookInputs,
  textbookDraft,
  validBookInput,
  emptyBookInput,
} from '../src/features/tutoring/textbookForm.ts';
import { buildTutoringRequest } from '../src/features/tutoring/createModel.ts';
const schedules = [{ dayOfWeek: 1, startTime: '18:00', endTime: '19:30' }];
const first = { name: '개념원리 중2', unit: 'Chapter', customUnit: '', progress: '1' };
test('각 교재의 이름·단위·시작 진도를 독립적으로 보존하고 서버 단위 코드로 변환한다', () => {
  const books = [
    first,
    { name: '워크북', unit: 'Page', customUnit: '', progress: '42' },
    { name: '보충 교재', unit: '기타', customUnit: '강', progress: '0' },
  ];
  const draft = textbookDraft(books, schedules);
  assert.deepEqual(textbookInputs(draft), books);
  assert.deepEqual(draft.extraBooks, [
    { name: '워크북', progressUnit: 'PAGE', startPosition: 42 },
    { name: '보충 교재', progressUnit: 'CUSTOM', customUnitLabel: '강', startPosition: 0 },
  ]);
  const changed = books.map((book, index) => (index === 1 ? { ...book, progress: '45' } : book));
  assert.equal(textbookDraft(changed, schedules).currentProgress, '1');
  assert.equal(textbookDraft(changed, schedules).extraBooks[0].startPosition, 45);
  assert.equal(textbookDraft(changed, schedules).extraBooks[1].startPosition, 0);
});
test('첫 교재·추가 교재의 모든 단위를 같은 코드로 보내고 커리큘럼 값도 보존한다', () => {
  for (const [unit, code] of Object.entries({
    Unit: 'UNIT',
    단원: 'SECTION',
    Chapter: 'CHAPTER',
    Page: 'PAGE',
    회: 'ROUND',
  })) {
    const draft = textbookDraft(
      [
        { ...first, unit },
        { ...first, unit },
      ],
      schedules,
    );
    assert.equal(draft.extraBooks[0].progressUnit, code);
    assert.deepEqual(textbookInputs(draft), [
      { ...first, unit },
      { ...first, unit },
    ]);
  }
  const input = textbookInputs(
    { title: '주교재', unit: 'Unit', otherUnit: '', currentProgress: '3', schedules },
    [{ name: '연결 교재', progressUnit: 'CUSTOM', customUnitLabel: 'Lesson', startPosition: 6 }],
  );
  assert.equal(input[1].name, '연결 교재');
  assert.equal(input[1].progress, '6');
});
test('빈 교재·초과 길이·잘못된 진도는 거부하고 추가 교재의 미입력 시작 진도는 유지한다', () => {
  assert.equal(validBookInput(emptyBookInput()), false);
  assert.equal(validBookInput(first, true), true);
  for (const book of [
    { ...first, name: '가'.repeat(21) },
    { ...first, unit: null },
    { ...first, progress: '-1' },
    { ...first, progress: '1.5' },
    { ...first, progress: '2147483648' },
    { ...first, unit: '기타', customUnit: '' },
  ])
    assert.equal(validBookInput(book), false);
  assert.equal(validBookInput({ ...first, progress: '' }, true), false);
  assert.equal(validBookInput({ ...first, progress: '' }), true);
  const draft = textbookDraft([first, { ...first, progress: '' }], schedules);
  assert.equal(Object.hasOwn(draft.extraBooks[0], 'startPosition'), false);
  assert.equal(textbookInputs(draft)[1].progress, '');
});
test('등록·수정된 다섯 교재를 최종 과외 생성 요청까지 그대로 전달한다', () => {
  const books = [
    first,
    ...Array.from({ length: 4 }, (_, i) => ({
      name: `추가 교재 ${i + 1}`,
      unit: i === 0 ? '기타' : 'Page',
      customUnit: i === 0 ? '강' : '',
      progress: String(i + 2),
    })),
  ];
  const result = buildTutoringRequest(
    {
      operation: null,
      student: {
        name: '테스트',
        grade: '고1',
        otherGrade: '',
        subjects: ['영어'],
        otherSubject: '',
      },
      textbook: textbookDraft(books, schedules),
      settlement: {
        count: 8,
        timing: 'PREPAID',
        fee: '360000',
        bank: { code: '004', name: '국민' },
        otherBankName: '',
        accountNumber: '123456789012',
        holder: '예금주',
      },
    },
    [{ phone: '01012345678', title: '어머님' }],
    '',
  );
  assert.equal(result.textbooks.length, 5);
  assert.deepEqual(
    result.textbooks.map((book) => book.startPosition),
    [1, 2, 3, 4, 5],
  );
  assert.equal(result.textbooks[0].progressUnit, 'CHAPTER');
  assert.equal(result.textbooks[1].customUnitLabel, '강');
  assert.equal(result.textbooks[2].progressUnit, 'PAGE');
});
