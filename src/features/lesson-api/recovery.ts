import { sessionRevision, subscribeSession } from '../../apis/session';
const results = new Map<string, unknown>();
const uncertain = new Set<string>();
subscribeSession(() => {
  results.clear();
  uncertain.clear();
});
const key = (id: string) => `${sessionRevision()}:${id}`;
export function readRecovery<T>(id: string): T | undefined {
  return results.get(key(id)) as T | undefined;
}
export function saveRecovery<T>(id: string, result: T) {
  results.set(key(id), result);
  uncertain.delete(key(id));
}
export function isUncertain(id: string) {
  return uncertain.has(key(id));
}
export function markUncertain(id: string) {
  uncertain.add(key(id));
}
export function lessonKey(id: number, ref: object) {
  return `${id}:${JSON.stringify(Object.entries(ref).sort(([a], [b]) => a.localeCompare(b)))}`;
}

export function makeupResendKey(tutoringId: number, requestId: number) {
  return `makeup-resend:${tutoringId}:${requestId}`;
}
