// 인증 주체가 바뀌면 이전 화면의 초안·비동기 결과를 폐기합니다.
let revision = 0;
let identity: string | null = null;
let initialized = false;
const listeners = new Set<() => void>();
export const sessionIdentity = () => identity;
export const sessionRevision = () => revision;
export function subscribeSession(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
export function tokenSubject(token: string | null): string | null {
  if (!token) return null;
  try {
    const part = token.split('.')[1].replaceAll('-', '+').replaceAll('_', '/');
    const payload = JSON.parse(atob(part.padEnd(Math.ceil(part.length / 4) * 4, '=')));
    return typeof payload.sub === 'string' && payload.sub ? payload.sub : null;
  } catch {
    return null;
  }
}
export function updateSession(token: string | null) {
  const next = tokenSubject(token);
  if (initialized && next === identity) return;
  initialized = true;
  identity = next;
  revision += 1;
  listeners.forEach((listener) => listener());
}
