import { positiveId } from './model';
export type TimeOptions = {
  date: string;
  startTime: string;
  endTime: string;
  options: string[];
  hasAcceptedParent: boolean;
};
export type TimeChange = {
  timeChangeId: number;
  sessionId: number | null;
  date: string;
  beforeStartTime: string;
  beforeEndTime: string;
  afterStartTime: string;
  afterEndTime: string;
  status: 'REQUESTED' | 'APPLIED' | 'CANCELED';
};
const time = (v: string) => typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d(:00)?$/.test(v);
const date = (v: string) =>
  typeof v === 'string' &&
  /^\d{4}-\d{2}-\d{2}$/.test(v) &&
  Number.isFinite(new Date(v + 'T00:00:00Z').getTime()) &&
  new Date(v + 'T00:00:00Z').toISOString().slice(0, 10) === v;
export function parseTimeOptions(v: TimeOptions) {
  if (
    !v ||
    !date(v.date) ||
    !time(v.startTime) ||
    !time(v.endTime) ||
    typeof v.hasAcceptedParent !== 'boolean' ||
    !Array.isArray(v.options) ||
    new Set(v.options).size !== v.options.length ||
    v.options.some(
      (t) => !/^((09|1\d|20|21):(00|30)|22:00)$/.test(t) || t === v.startTime.slice(0, 5),
    )
  )
    throw new Error('변경 가능한 시간을 확인할 수 없어요. 다시 불러와 주세요.');
  return v;
}
export function parseTimeChange(v: TimeChange, id?: number) {
  if (
    !v ||
    !positiveId(v.timeChangeId) ||
    (id !== undefined && v.timeChangeId !== id) ||
    (v.sessionId !== null && !positiveId(v.sessionId)) ||
    !date(v.date) ||
    ![v.beforeStartTime, v.beforeEndTime, v.afterStartTime, v.afterEndTime].every(time) ||
    !['REQUESTED', 'APPLIED', 'CANCELED'].includes(v.status) ||
    (v.status === 'APPLIED' && !positiveId(v.sessionId))
  )
    throw new Error('시간 변경 결과를 확인할 수 없어요. 일정을 다시 불러와 주세요.');
  return v;
}
