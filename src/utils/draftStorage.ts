import { sessionIdentity, subscribeSession } from '@/apis/session';

// 새로고침해도 남아야 하는 입력값을 웹 탭의 sessionStorage에 둡니다. 탭을 닫으면 지워집니다.
// 네이티브에는 sessionStorage가 없어 아무것도 저장하지 않습니다.
const PREFIX = 'sudam-draft:';
const OWNER = `${PREFIX}owner`;

const storage = () => {
  try {
    return globalThis.sessionStorage ?? null;
  } catch {
    // 브라우저가 저장소 접근을 막은 경우
    return null;
  }
};

export function loadDraft<T>(key: string): T | undefined {
  try {
    const value = storage()?.getItem(PREFIX + key);
    return value ? (JSON.parse(value) as T) : undefined;
  } catch {
    return undefined;
  }
}

export function saveDraft(key: string, value: unknown) {
  try {
    storage()?.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // 저장 공간이 없으면 메모리 상태만 씁니다.
  }
}

export function removeDraft(key: string) {
  storage()?.removeItem(PREFIX + key);
}

// 로그아웃·만료되거나 다른 계정으로 바뀌면 이전 사람의 입력값을 지웁니다.
subscribeSession(() => {
  const store = storage();
  if (!store) return;
  const identity = sessionIdentity();
  if (identity && store.getItem(OWNER) === identity) return;
  // 로그인 전에 저장한 값(주인 없음)은 처음 확인한 계정의 것으로 봅니다.
  const unowned = identity && !store.getItem(OWNER);
  if (!unowned) {
    Object.keys(store)
      .filter((key) => key.startsWith(PREFIX))
      .forEach((key) => store.removeItem(key));
  }
  if (identity) store.setItem(OWNER, identity);
});
