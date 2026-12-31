export const INSTALL_GUIDANCE_KEY = 'sudam.install-guidance.v1';
type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem'>;

/** 설치·닫힘은 이 브라우저의 안내 상태이며 알림 허용 상태와는 별개입니다. */
export function createInstallGuidanceStore(
  storage: () => Storage | null,
  standalone: () => boolean,
) {
  let hidden = false;
  const listeners = new Set<() => void>();
  function remember(value: 'dismissed' | 'installed') {
    hidden = true;
    try {
      storage()?.setItem(INSTALL_GUIDANCE_KEY, value);
    } catch {
      /* 저장이 막혀도 현재 실행에서는 숨깁니다. */
    }
    listeners.forEach((listener) => listener());
  }
  return {
    visible() {
      if (hidden || standalone()) return false;
      try {
        return !['dismissed', 'installed'].includes(storage()?.getItem(INSTALL_GUIDANCE_KEY) ?? '');
      } catch {
        return true;
      }
    },
    dismiss: () => remember('dismissed'),
    installed: () => remember('installed'),
    notify: () => listeners.forEach((listener) => listener()),
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
