import test from 'node:test';
import assert from 'node:assert/strict';
import { homeIntroductionCard } from '../src/features/home/preparationModel.ts';

const response = (state) => ({
  stage: 'TEACHING',
  tabsLocked: false,
  card: null,
  introCard: { state, filledCount: 3, sectionCount: 8, price: 12900 },
  pass: null,
});

test('과외 생성 후 준비 카드가 없어도 진단 결과와 승인 대기 카드를 유지한다', () => {
  assert.deepEqual(homeIntroductionCard(response('DIAGNOSED')), {
    status: 'saved',
    description: '8칸 중 3칸 완성 · 소개서 전문 받기 12,900원',
  });
  assert.equal(homeIntroductionCard(response('PENDING')).status, 'pending');
});

test('진단 전·승인 완료·서버 카드 없음 상태에는 추가 결제 카드를 표시하지 않는다', () => {
  assert.equal(homeIntroductionCard(response('NONE')), undefined);
  assert.equal(homeIntroductionCard(response('UNLOCKED')), undefined);
  assert.equal(homeIntroductionCard({ ...response('DIAGNOSED'), introCard: null }), undefined);
});
