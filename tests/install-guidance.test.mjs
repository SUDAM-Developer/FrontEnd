import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInstallGuidanceStore,
  INSTALL_GUIDANCE_KEY,
} from '../src/features/home/installGuidanceStore.ts';
const storage = () => {
  const map = new Map();
  return { getItem: (key) => map.get(key) ?? null, setItem: (key, value) => map.set(key, value) };
};
test('닫은 홈 화면 안내는 새 화면·새 실행에서도 유지한다', () => {
  const saved = storage();
  const first = createInstallGuidanceStore(
    () => saved,
    () => false,
  );
  assert.equal(first.visible(), true);
  first.dismiss();
  assert.equal(first.visible(), false);
  assert.equal(saved.getItem(INSTALL_GUIDANCE_KEY), 'dismissed');
  assert.equal(
    createInstallGuidanceStore(
      () => saved,
      () => false,
    ).visible(),
    false,
  );
});
test('설치된 앱과 이미 추가한 사용자는 알림 권한과 무관하게 설치 안내를 숨긴다', () => {
  const saved = storage();
  assert.equal(
    createInstallGuidanceStore(
      () => saved,
      () => true,
    ).visible(),
    false,
  );
  const first = createInstallGuidanceStore(
    () => saved,
    () => false,
  );
  first.installed();
  assert.equal(saved.getItem(INSTALL_GUIDANCE_KEY), 'installed');
  assert.equal(
    createInstallGuidanceStore(
      () => saved,
      () => false,
    ).visible(),
    false,
  );
});
test('저장소 접근이 막혀도 오류 없이 현재 실행의 닫힘 상태를 유지한다', () => {
  const store = createInstallGuidanceStore(
    () => {
      throw new Error('blocked');
    },
    () => false,
  );
  assert.equal(store.visible(), true);
  store.dismiss();
  assert.equal(store.visible(), false);
});
test('설치와 닫힘 이벤트를 구독자에게 알리고 구독 해제 후 호출하지 않는다', () => {
  const saved = storage();
  const store = createInstallGuidanceStore(
    () => saved,
    () => false,
  );
  let changes = 0;
  const stop = store.subscribe(() => changes++);
  saved.setItem(INSTALL_GUIDANCE_KEY, 'installed');
  store.notify();
  assert.equal(store.visible(), false);
  assert.equal(changes, 1);
  stop();
  store.dismiss();
  assert.equal(changes, 1);
});
