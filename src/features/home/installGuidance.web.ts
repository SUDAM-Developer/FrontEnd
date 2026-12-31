import { useSyncExternalStore } from 'react';
import { createInstallGuidanceStore } from './installGuidanceStore';
const isStandalone = () =>
  typeof window !== 'undefined' &&
  (window.matchMedia?.('(display-mode: standalone)').matches === true ||
    window.matchMedia?.('(display-mode: fullscreen)').matches === true ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true);
const store = createInstallGuidanceStore(
  () => (typeof window === 'undefined' ? null : window.localStorage),
  isStandalone,
);
function subscribe(listener: () => void) {
  const stop = store.subscribe(listener);
  const refresh = () => {
    if (isStandalone()) store.installed();
    else store.notify();
  };
  const installed = () => store.installed();
  const mode = window.matchMedia?.('(display-mode: standalone)');
  window.addEventListener('appinstalled', installed);
  window.addEventListener('storage', refresh);
  window.addEventListener('pageshow', refresh);
  window.addEventListener('focus', refresh);
  mode?.addEventListener?.('change', refresh);
  if (isStandalone()) store.installed();
  return () => {
    stop();
    window.removeEventListener('appinstalled', installed);
    window.removeEventListener('storage', refresh);
    window.removeEventListener('pageshow', refresh);
    window.removeEventListener('focus', refresh);
    mode?.removeEventListener?.('change', refresh);
  };
}
export function useInstallGuidance() {
  return useSyncExternalStore(subscribe, store.visible, () => false);
}
export const dismissInstallGuidance = store.dismiss;
export const confirmInstalled = store.installed;
