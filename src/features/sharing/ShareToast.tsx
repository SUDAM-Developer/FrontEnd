import { useSyncExternalStore } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Toast } from '@/components/Toast';

let message = '';
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export function showShareToast(next: string) {
  message = next;
  listeners.forEach((listener) => listener());
}
const hide = () => showShareToast('');

/** 공유를 마치면 화면이 바뀌어도 안내가 보이도록 앱 최상단에 하나만 둡니다. */
export function ShareToast() {
  const current = useSyncExternalStore(
    subscribe,
    () => message,
    () => '',
  );
  const insets = useSafeAreaInsets();
  if (!current) return null;
  // 화면 하단 버튼(56) 위 12px 자리입니다.
  return (
    <Toast message={current} onHide={hide} style={{ bottom: Math.max(insets.bottom, 24) + 100 }} />
  );
}
