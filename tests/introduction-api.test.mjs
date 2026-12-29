import { toggleFit } from '../src/features/introduction/input.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';
import {
  introInputBody,
  introDraftBody,
  restoreIntroInput,
  parseIntro,
  diagnosisView,
} from '../src/features/introduction/apiModel.ts';
const input = () => ({
  school: '실제 학교 전공',
  status: '재학생',
  experiences: ['학원 조교'],
  strengths: ['학교 기출 분석'],
  lessonStyles: ['내신 대비'],
  targets: ['중등'],
  fits: ['내신 집중'],
  achievement: '',
});
const response = () => ({
  status: 'DIAGNOSED',
  referenceCount: null,
  typicalLength: null,
  subjects: ['MATH'],
  subjectOther: null,
  inputs: introInputBody(input()),
  aiStatus: 'DONE',
  lengthMode: 'NORMAL',
  copiedAt: null,
  totalLength: 52,
  sections: [
    {
      sectionKey: 'CARE',
      sortOrder: 6,
      title: '서버 관리 방식',
      core: true,
      usagePercent: null,
      fillStatus: 'FILLED',
      isAiDraft: false,
      isLocked: false,
      body: '서버 공개 본문',
      length: 12,
    },
    {
      sectionKey: 'ABOUT',
      sortOrder: 2,
      title: '서버 선생님 소개',
      core: true,
      usagePercent: 70,
      fillStatus: 'SUDAM_FILLS',
      isAiDraft: true,
      isLocked: true,
      body: '내려와도 숨겨야 할 본문',
      length: 40,
    },
  ],
});
test('단일·복수 선택 항목을 각각의 요청 코드로 변환한다', () => {
  const v = introInputBody(input());
  assert.deepEqual(v.experience, { code: 'ACADEMY_ASSISTANT' });
  assert.deepEqual(v.targetLevels, [{ code: 'MIDDLE' }]);
  assert.deepEqual(v.fitStudents, [{ code: 'SCHOOL_EXAM' }]);
  assert.equal(v.achievementLine, null);
  assert.throws(() => introInputBody({ ...input(), targets: [] }));
  assert.throws(() => introInputBody({ ...input(), experiences: ['학원 조교', '학원 강사'] }));
  assert.throws(() => introInputBody({ ...input(), school: '가'.repeat(25) }));
  const other = introInputBody({ ...input(), status: '기타', other: { status: '직장인' } });
  assert.deepEqual(other.currentStatus, { code: 'OTHER', other: '직장인' });
  assert.equal(restoreIntroInput(other).other.status, '직장인');
});
test('잠긴 본문은 제거하고 진단 수치·표시 문구를 실제 응답에서 만든다', () => {
  const v = parseIntro(response());
  assert.equal(v.sections.find((s) => s.sectionKey === 'ABOUT').body, null);
  const view = diagnosisView(v, 5400);
  assert.equal(view.price, 5400);
  assert.equal(view.estimatedCharacters, 52);
  assert.equal(view.inputCount, 1);
  assert.equal(view.comparisonLabel, '소개서 구성을 확인해요');
  assert.equal(view.sections.find((s) => s.id === 'teacher').previewText, undefined);
  assert.equal(view.sections.find((s) => s.id === 'management').isAiDraft, false);
  assert.throws(() =>
    parseIntro({ ...response(), sections: [{ ...response().sections[0], sectionKey: 'UNKNOWN' }] }),
  );
});
const calls = [];
const url = (s) =>
  `data:text/javascript;base64,${Buffer.from(ts.transpileModule(s, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText).toString('base64')}`;
const client = url('export const request=(p,o)=>globalThis.__introRequest(p,o);');
let source = await readFile(new URL('../src/apis/introduction.ts', import.meta.url), 'utf8');
source = source
  .replace("'./client'", JSON.stringify(client))
  .replaceAll(
    "'@/features/introduction/apiModel'",
    JSON.stringify(new URL('../src/features/introduction/apiModel.ts', import.meta.url).href),
  );
const api = await import(url(source));
test('입력 저장·칸 수정·길이·복사 기록만 실제 명세 경로로 호출한다', async () => {
  globalThis.__introRequest = async (path, options) => {
    calls.push({ path, options });
    return response();
  };
  try {
    const signal = new AbortController().signal;
    const body = introInputBody(input());
    await api.getIntroduction(signal);
    await api.saveIntroduction(body, signal);
    await api.editIntroduction('CARE', '저장할 본문', signal);
    await api.changeIntroductionLength('SHORT', signal);
    await api.markIntroductionCopied(signal);
    assert.deepEqual(
      calls.map((v) => v.path),
      [
        '/api/v1/intros/me',
        '/api/v1/intros/me',
        '/api/v1/intros/me/sections/CARE',
        '/api/v1/intros/me/length',
        '/api/v1/intros/me/copies',
      ],
    );
    assert.deepEqual(calls[1].options.body, body);
    assert.deepEqual(calls[2].options.body, { body: '저장할 본문' });
    assert.deepEqual(calls[3].options.body, { lengthMode: 'SHORT' });
    assert.ok(calls.every((v) => v.options.signal === signal && v.options.auth !== false));
    await assert.rejects(api.editIntroduction('CARE', '가'.repeat(1001), signal));
    assert.equal(calls.length, 5);
  } finally {
    delete globalThis.__introRequest;
    calls.length = 0;
  }
});

test('미완성 소개서의 모든 칸을 보내고 빈 기타·해제한 선택을 복원한다', async () => {
  const partial = {
    ...input(),
    school: '',
    status: '기타',
    other: { status: '' },
    experiences: [],
    lessonStyles: [],
    targets: [],
    fits: [],
    strengths: [],
  };
  const body = introDraftBody(partial);
  assert.deepEqual(body, {
    schoolMajor: '',
    currentStatus: { code: 'OTHER', other: '' },
    experience: null,
    strengths: [],
    style: null,
    targetLevels: [],
    fitStudents: [],
    achievementLine: null,
  });
  assert.deepEqual(restoreIntroInput(body), partial);
  const r = parseIntro({ ...response(), draft: body });
  assert.equal(r.draft.currentStatus.other, '');
  globalThis.__introRequest = async (path, options) => {
    assert.equal(path, '/api/v1/intros/me/draft');
    assert.equal(options.method, 'PUT');
    assert.deepEqual(options.body, body);
    return r;
  };
  try {
    await api.saveIntroductionDraft(body, new AbortController().signal);
  } finally {
    delete globalThis.__introRequest;
  }
});

test('소개서 복수 선택과 기타를 진단·임시 저장·복원에서 모두 보존한다', () => {
  const selected = {
    ...input(),
    targets: ['초등', '중등', '기타'],
    fits: ['기초부터 차근차근', '내신 집중', '기타'],
    other: { target: '대학생', fit: '학습 습관' },
  };
  for (const body of [introInputBody(selected), introDraftBody(selected)]) {
    assert.equal(body.targetLevels.length, 3);
    assert.equal(body.fitStudents.length, 3);
    assert.equal(body.targetLevels[2].other, '대학생');
    assert.deepEqual(restoreIntroInput(body).targets, selected.targets);
    assert.deepEqual(restoreIntroInput(body).fits, selected.fits);
    assert.equal(restoreIntroInput(body).other.fit, '학습 습관');
    assert.equal('targetLevel' in body, false);
    assert.equal('fitStudent' in body, false);
  }
  assert.throws(() => introInputBody({ ...selected, fits: [...selected.fits, '수능 집중'] }));
  assert.throws(() => introDraftBody({ ...selected, fits: [...selected.fits, '수능 집중'] }));
  assert.throws(() => introInputBody({ ...selected, targets: ['초등', '초등'] }));
  assert.throws(() =>
    introInputBody({ ...selected, lessonStyles: ['개념 위주', '문제풀이 위주'] }),
  );
});

test('이전 단일 저장본은 복원하지만 명시된 빈 배열을 이전 선택으로 되살리지 않는다', () => {
  const legacy = { targetLevel: { code: 'MIDDLE' }, fitStudent: { code: 'SCHOOL_EXAM' } };
  assert.deepEqual(restoreIntroInput(legacy).targets, ['중등']);
  assert.deepEqual(restoreIntroInput(legacy).fits, ['내신 집중']);
  assert.deepEqual(restoreIntroInput({ ...legacy, targetLevels: [], fitStudents: [] }).targets, []);
  assert.deepEqual(restoreIntroInput({ ...legacy, targetLevels: [], fitStudents: [] }).fits, []);
});

test('잘 맞는 학생 네 번째 선택은 막고 이미 고른 항목 해제는 허용한다', () => {
  const selected = ['기초부터 차근차근', '내신 집중', '수능 집중'];
  assert.deepEqual(toggleFit(selected, '상위권 굳히기'), selected);
  assert.deepEqual(toggleFit(selected, '내신 집중'), ['기초부터 차근차근', '수능 집중']);
});
