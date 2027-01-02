import type { LessonContext, SessionRecord, Textbook } from '../session-record/types';
export const homeworkResultCodes = { 완료: 'DONE', 일부: 'PARTIAL', 안함: 'NOT_DONE' } as const;
export const hasPreviousHomework = (value: string | null | undefined) => Boolean(value?.trim());
export const validProgressValue = (value: string, minimum = 0) =>
  /^\d+$/.test(value) &&
  Number.isSafeInteger(Number(value)) &&
  Number(value) >= minimum &&
  Number(value) <= 2147483647;
export type LessonRef = { sessionId: number } | { scheduleId: number; originalDate: string };
export const positiveId = (v: unknown): v is number =>
  typeof v === 'number' && Number.isSafeInteger(v) && v > 0;
export function lessonRef(value: {
  sessionId?: unknown;
  scheduleId?: unknown;
  originalDate?: unknown;
}): LessonRef {
  if (positiveId(value.sessionId)) return { sessionId: value.sessionId };
  if (
    positiveId(value.scheduleId) &&
    typeof value.originalDate === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(value.originalDate) &&
    new Date(`${value.originalDate}T00:00:00Z`).toISOString().slice(0, 10) === value.originalDate
  )
    return { scheduleId: value.scheduleId, originalDate: value.originalDate };
  throw new Error('수업 정보를 확인할 수 없어요. 일정에서 다시 선택해 주세요.');
}
export type RecordQuery = LessonRef | { date: string };
export type RecordSaveRef =
  LessonRef | { recordDate: string } | (LessonRef & { recordDate: string });
export type NearbyLesson = {
  sessionId: number | null;
  scheduleId: number | null;
  originalDate: string | null;
  date: string;
};
export function validRecordDate(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(value + 'T00:00:00Z')) &&
    new Date(value + 'T00:00:00Z').toISOString().slice(0, 10) === value
  );
}
export function recordQuery(value: {
  date?: unknown;
  sessionId?: unknown;
  scheduleId?: unknown;
  originalDate?: unknown;
}): RecordQuery {
  if (value.date != null) {
    if (
      !validRecordDate(value.date) ||
      value.sessionId != null ||
      value.scheduleId != null ||
      value.originalDate != null
    )
      throw new Error('기록 날짜 또는 수업 중 하나만 선택해 주세요.');
    return { date: value.date };
  }
  return lessonRef(value);
}
export type RecordForm = {
  sessionId: number | null;
  scheduleId: number | null;
  originalDate: string | null;
  sessionDate: string;
  startTime: string | null;
  endTime: string | null;
  studentName: string;
  sameDayCancelRecognized: boolean;
  noInCycle: number;
  cycle: { cycleNo: number; recognizedCount: number; settlementSessionCount: number };
  textbooks: {
    textbookId: number;
    name: string;
    progressUnit: string;
    customUnitLabel: string | null;
    lastPosition: number;
  }[];
  nearbyLesson?: NearbyLesson | null;
  sameDayRecordSessionId?: number | null;
  previousHomework: string | null;
  record: RecordDetail | null;
};
export type RecordDetail = {
  understanding: 'HIGH' | 'MEDIUM' | 'LOW';
  previousHomeworkResult: 'DONE' | 'PARTIAL' | 'NOT_DONE' | null;
  nextHomework: string | null;
  observationMemo: string | null;
  progress: { textbookId: number; startPosition: number; endPosition: number }[];
};
export type UpdateRecordBody = RecordDetail;
export function parseRecordForm(v: RecordForm): RecordForm {
  const dateOnly = v && v.sessionId == null && v.scheduleId == null && v.originalDate == null;
  if (
    !v ||
    !v.studentName ||
    (!(dateOnly && v.startTime == null && v.endTime == null) &&
      (!v.startTime ||
        !v.endTime ||
        !/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(v.startTime) ||
        !/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(v.endTime))) ||
    !/^\d{4}-\d{2}-\d{2}$/.test(v.sessionDate) ||
    !v.cycle ||
    !Number.isInteger(v.noInCycle) ||
    v.noInCycle < 1 ||
    !Number.isInteger(v.cycle.recognizedCount) ||
    v.cycle.recognizedCount < 0 ||
    !Number.isInteger(v.cycle.settlementSessionCount) ||
    v.cycle.settlementSessionCount < 1 ||
    v.cycle.settlementSessionCount > 20 ||
    typeof v.sameDayCancelRecognized !== 'boolean' ||
    !Array.isArray(v.textbooks) ||
    v.textbooks.length > 5 ||
    v.textbooks.some(
      (b) =>
        !positiveId(b.textbookId) ||
        !b.name ||
        !['UNIT', 'SECTION', 'CHAPTER', 'PAGE', 'ROUND', 'CUSTOM'].includes(b.progressUnit) ||
        (b.progressUnit === 'CUSTOM' && !b.customUnitLabel?.trim()) ||
        !Number.isInteger(b.lastPosition) ||
        b.lastPosition < 0,
    ) ||
    new Set(v.textbooks.map((b) => b.textbookId)).size !== v.textbooks.length
  )
    throw new Error('수업 기록 정보를 확인할 수 없어요. 다시 조회해 주세요.');
  if (!validRecordDate(v.sessionDate)) throw new Error('기록 날짜를 확인해 주세요.');
  if (!dateOnly) lessonRef(v);
  if (v.sameDayRecordSessionId != null && !positiveId(v.sameDayRecordSessionId))
    throw new Error('기존 기록을 확인할 수 없어요.');
  if (v.nearbyLesson != null) {
    lessonRef(v.nearbyLesson);
    if (
      !validRecordDate(v.nearbyLesson.date) ||
      Math.abs(
        Date.parse(v.nearbyLesson.date + 'T00:00:00Z') - Date.parse(v.sessionDate + 'T00:00:00Z'),
      ) >
        3 * 86400000
    )
      throw new Error('가까운 예정 수업을 확인할 수 없어요.');
  }
  if (v.record !== null) {
    const r = v.record;
    if (
      !positiveId(v.sessionId) ||
      !r ||
      !['HIGH', 'MEDIUM', 'LOW'].includes(r.understanding) ||
      (r.previousHomeworkResult !== null &&
        !['DONE', 'PARTIAL', 'NOT_DONE'].includes(r.previousHomeworkResult)) ||
      [r.nextHomework, r.observationMemo].some(
        (value) => value !== null && typeof value !== 'string',
      ) ||
      !Array.isArray(r.progress) ||
      r.progress.some(
        (item) =>
          !item ||
          !v.textbooks.some((book) => book.textbookId === item.textbookId) ||
          !Number.isSafeInteger(item.startPosition) ||
          item.startPosition < 0 ||
          !Number.isSafeInteger(item.endPosition) ||
          item.endPosition < item.startPosition,
      ) ||
      new Set(r.progress.map((item) => item.textbookId)).size !== r.progress.length
    )
      throw new Error('저장된 수업 기록을 확인할 수 없어요.');
  }
  return v;
}
const units: Record<string, string> = {
  UNIT: 'Unit',
  SECTION: '단원',
  CHAPTER: 'Chapter',
  PAGE: 'Page',
  ROUND: '회',
};
export function toLesson(form: RecordForm, teacherLabel: string): LessonContext {
  return {
    lessonId: String(form.sessionId ?? form.scheduleId ?? form.sessionDate),
    studentName: form.studentName,
    dateLabel: formatRecordDate(form.sessionDate),
    sessionNumber: form.noInCycle,
    completedCount: form.cycle.recognizedCount,
    totalCount: form.cycle.settlementSessionCount,
    sameDayCancellationCounts: form.sameDayCancelRecognized,
    parentConsented: false,
    teacherLabel,
    textbooks: form.textbooks.map((b) => ({
      id: String(b.textbookId),
      name: b.name,
      unit: units[b.progressUnit] ?? b.customUnitLabel ?? '',
      previousProgress: `${units[b.progressUnit] ?? b.customUnitLabel ?? ''} ${b.lastPosition}`,
      minimumProgress: b.lastPosition,
      suggestions: [1, 2, 3]
        .map((n) => String(b.lastPosition + n))
        .filter((v) => validProgressValue(v)),
    })),
    homeworkSuggestions: [],
    previousHomework: form.previousHomework?.trim() || null,
  };
}
export function recordBody(ref: RecordSaveRef, form: RecordForm, record: SessionRecord) {
  const seen = new Set<string>();
  const progress = record.progress.flatMap((p) => {
    const book = form.textbooks.find((b) => String(b.textbookId) === p.book.id);
    if (!book || seen.has(p.book.id)) throw new Error('교재 정보를 다시 확인해 주세요.');
    seen.add(p.book.id);
    if (p.skipped) return [];
    if (!validProgressValue(p.value, book.lastPosition))
      throw new Error('진도는 지난 진도와 같거나 큰 숫자로 입력해 주세요.');
    return [
      {
        textbookId: book.textbookId,
        startPosition: Math.min(book.lastPosition + 1, Number(p.value)),
        endPosition: Number(p.value),
      },
    ];
  });
  if (
    hasPreviousHomework(form.previousHomework) &&
    !Object.hasOwn(homeworkResultCodes, record.previousHomework)
  )
    throw new Error('지난 숙제 수행을 선택해 주세요.');
  if (record.nextHomework.length > 100 || record.observation.length > 100)
    throw new Error('숙제와 관찰 메모는 각각 100자 이내로 입력해 주세요.');
  return {
    ...ref,
    progress,
    understanding: ({ 상: 'HIGH', 중: 'MEDIUM', 하: 'LOW' } as const)[record.understanding],
    ...(hasPreviousHomework(form.previousHomework)
      ? {
          previousHomeworkResult: homeworkResultCodes[record.previousHomework],
        }
      : {}),
    nextHomework: record.nextHomework,
    observationMemo: record.observation,
  };
}
export const cancelCodes = {
  '학생 당일 취소': 'STUDENT_SAME_DAY',
  '학생 사전 취소': 'STUDENT_ADVANCE',
  '선생님 사정': 'TEACHER',
  공휴일: 'HOLIDAY',
} as const;

export function textbookInput(book: Omit<Textbook, 'id'>) {
  if (!book.name.trim() || book.name.trim().length > 20 || !book.unit.trim())
    throw new Error('교재명과 진도 단위를 확인해 주세요.');
  const units: Record<string, string> = {
    Unit: 'UNIT',
    단원: 'SECTION',
    Chapter: 'CHAPTER',
    페이지: 'PAGE',
    Page: 'PAGE',
    회: 'ROUND',
  };
  const progressUnit = units[book.unit] ?? 'CUSTOM';
  const start = book.previousProgress?.trim() ?? '';
  if (
    (progressUnit === 'CUSTOM' && book.unit.trim().length > 5) ||
    (start !== '' && (!/^\d+$/.test(start) || Number(start) > 2147483647))
  )
    throw new Error('시작 진도는 0 이상의 숫자, 직접 입력 단위는 5자 이내로 입력해 주세요.');
  return {
    name: book.name.trim(),
    progressUnit,
    ...(progressUnit === 'CUSTOM' ? { customUnitLabel: book.unit.trim() } : {}),
    ...(start !== '' ? { startPosition: Number(start) } : {}),
  };
}

/** 같은 날 예정 수업은 연결하고, 다른 날 후보는 명시적 선택을 기다립니다. */
export function dateRecordReference(
  form: RecordForm,
  choice?: 'nearby' | 'extra',
): RecordSaveRef | null {
  if (form.sameDayRecordSessionId)
    throw new Error('이미 기록한 날짜예요. 기록 수정을 선택해 주세요.');
  if (choice === 'extra' || !form.nearbyLesson) return { recordDate: form.sessionDate };
  if (form.nearbyLesson.date !== form.sessionDate && choice !== 'nearby') return null;
  return { ...lessonRef(form.nearbyLesson), recordDate: form.sessionDate };
}

/** ISO 날짜는 현지 시간대로 변환하지 않고 디자인의 월·일·요일 형식으로 표시합니다. */
export function formatRecordDate(value: string) {
  if (!validRecordDate(value)) throw new Error('기록 날짜를 확인해 주세요.');
  const [year, month, day] = value.split('-').map(Number);
  const weekday = ['일', '월', '화', '수', '목', '금', '토'][
    new Date(Date.UTC(year, month - 1, day)).getUTCDay()
  ];
  return `${month}월 ${day}일 ${weekday}요일`;
}
