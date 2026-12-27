export type SessionProgress = { textbookName: string; startLabel: string; endLabel: string };
export type LessonUpdate = {
  studentName: string;
  teacherName: string;
  date: string;
  cycle: { noInCycle: number; settlementSessionCount: number };
  understanding: 'HIGH' | 'MEDIUM' | 'LOW' | null;
  previousHomeworkResult: 'DONE' | 'PARTIAL' | 'NOT_DONE' | null;
  progress: SessionProgress[];
  nextHomework: string | null;
  observationMemo: string | null;
  recentUpdates: { date: string; progress: SessionProgress[] }[];
};
export type SessionHomework = {
  teacherName: string;
  date: string;
  textbooks: string[];
  nextHomework: string | null;
};
const invalid = () => new Error('수업 안내를 확인하지 못했어요. 다시 시도해 주세요.');
function object(v: unknown): Record<string, unknown> {
  if (!v || typeof v !== 'object' || Array.isArray(v)) throw invalid();
  return v as Record<string, unknown>;
}
function text(v: unknown): string {
  if (typeof v !== 'string' || !v.trim()) throw invalid();
  return v;
}
function nullableText(v: unknown): string | null {
  if (v === null || v === undefined) return null;
  if (typeof v !== 'string') throw invalid();
  return v.trim() ? v : null;
}
function date(v: unknown): string {
  const value = text(v);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    !Number.isFinite(Date.parse(value + 'T00:00:00Z')) ||
    new Date(value + 'T00:00:00Z').toISOString().slice(0, 10) !== value
  )
    throw invalid();
  return value;
}
function list(v: unknown): unknown[] {
  if (!Array.isArray(v)) throw invalid();
  return v;
}
function progress(v: unknown): SessionProgress[] {
  return list(v).map((value) => {
    const item = object(value);
    return {
      textbookName: text(item.textbookName),
      startLabel: nullableText(item.startLabel) ?? '—',
      endLabel: nullableText(item.endLabel) ?? '—',
    };
  });
}
function enumOrNull<T extends string>(v: unknown, allowed: readonly T[]): T | null {
  if (v === null || v === undefined) return null;
  if (!allowed.includes(v as T)) throw invalid();
  return v as T;
}
export function parseLessonUpdate(value: unknown): LessonUpdate {
  const v = object(value),
    cycle = object(v.cycle);
  if (
    !Number.isSafeInteger(cycle.noInCycle) ||
    Number(cycle.noInCycle) < 1 ||
    !Number.isSafeInteger(cycle.settlementSessionCount) ||
    Number(cycle.settlementSessionCount) < 1
  )
    throw invalid();
  return {
    studentName: text(v.studentName),
    teacherName: text(v.teacherName),
    date: date(v.date),
    cycle: {
      noInCycle: Number(cycle.noInCycle),
      settlementSessionCount: Number(cycle.settlementSessionCount),
    },
    understanding: enumOrNull(v.understanding, ['HIGH', 'MEDIUM', 'LOW']),
    previousHomeworkResult: enumOrNull(v.previousHomeworkResult, ['DONE', 'PARTIAL', 'NOT_DONE']),
    progress: progress(v.progress),
    nextHomework: nullableText(v.nextHomework),
    observationMemo: nullableText(v.observationMemo),
    recentUpdates: list(v.recentUpdates).map((value) => {
      const item = object(value);
      return { date: date(item.date), progress: progress(item.progress) };
    }),
  };
}
export function parseSessionHomework(value: unknown): SessionHomework {
  const v = object(value);
  return {
    teacherName: text(v.teacherName),
    date: date(v.date),
    textbooks: list(v.textbooks).map(text),
    nextHomework: nullableText(v.nextHomework),
  };
}
