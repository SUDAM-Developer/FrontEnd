import { studentGoals } from './input';
import type { StudentInfo } from './input';
export type Choice = { code: string; other: string | null; label: string };
export type ConsultInput = {
  tutoringId?: number;
  studentName: string;
  gradeLevel: number;
  gradeOther?: string;
  subject: string;
  subjectOther?: string;
  currentLevel: { code: string; other?: string };
  goals: { code: string; other?: string }[];
  period: { code: string; other?: string };
  frequency: { code: string; other?: string };
  upcomingExam?: string;
  consultMemo?: string;
};
export type ConsultStudent = Omit<ConsultInput, 'goals'> & {
  consultStudentId: number;
  curriculumId: number | null;
  tutoringId: number | null;
  targetTutoringId?: number | null;
  readOnly: boolean;
  currentLevel: Choice;
  goals?: Choice[];
  goal?: Choice;
  period: Choice;
  frequency: Choice;
  gradeLabel: string;
  subjectName: string;
};
export type Curriculum = {
  curriculumId: number;
  consultStudentId: number;
  tutoringId: number | null;
  targetTutoringId?: number | null;
  studentName: string;
  gradeLabel: string;
  subjectName: string;
  goalLine: string;
  periodLabel: string;
  frequencyLabel: string;
  totalWeeks: number;
  lessonsPerWeek: number;
  minutesPerLesson: number;
  totalLessons: number;
  aiStatus: 'PENDING' | 'DONE' | 'FAILED';
  isAiDraft: boolean;
  readOnly: boolean;
  progressUnit: string;
  textbooks: {
    textbookId: number;
    name: string;
    role: 'MAIN_CANDIDATE' | 'SUB';
    isSelected: boolean;
  }[];
  stages: {
    sortOrder: number;
    periodLabel: string;
    weeks: number;
    name: string;
    content: string;
    progressText: string;
  }[];
  lessonStructure: { part: string; minutes: number }[];
  memoReflections: string[];
  suggestion: {
    days: string[];
    startTime: string;
    endTime: string;
    settlementLessons: number;
    paymentTiming: 'PREPAID' | 'POSTPAID';
    feeExample: number;
  } | null;
};
export const gradeCodes: Record<string, number> = {
  초6: 6,
  중1: 7,
  중2: 8,
  중3: 9,
  고1: 10,
  고2: 11,
  고3: 12,
  기타: 0,
};
export const subjectCodes: Record<string, string> = {
  영어: 'ENGLISH',
  수학: 'MATH',
  국어: 'KOREAN',
  과학: 'SCIENCE',
  사회: 'SOCIAL',
  기타: 'OTHER',
};
const levels: Record<string, string> = {
  상위권: 'TOP',
  중상위권: 'UPPER_MIDDLE',
  중위권: 'MIDDLE',
  하위권: 'LOWER',
  기타: 'OTHER',
};
const goals: Record<string, string> = {
  '내신 대비': 'SCHOOL_EXAM',
  '수능 대비': 'SUNEUNG',
  선행: 'ADVANCE',
  '기초 다지기': 'BASICS',
  기타: 'OTHER',
};
const periods: Record<string, string> = {
  '1개월': 'M1',
  '3개월': 'M3',
  '6개월': 'M6',
  '1년': 'Y1',
  기타: 'OTHER',
};
const frequencies: Record<string, string> = {
  '주 1회': 'W1',
  '주 2회': 'W2',
  '주 3회': 'W3',
  기타: 'OTHER',
};
function choice(label: string | null, map: Record<string, string>, other?: string) {
  const code = label && map[label];
  if (!code) throw new Error('필수 항목을 선택해 주세요.');
  if (code === 'OTHER' && (!other?.trim() || other.trim().length > 20))
    throw new Error('기타 항목은 1~20자로 입력해 주세요.');
  return { code, ...(code === 'OTHER' ? { other: other!.trim() } : {}) };
}
export function consultBody(info: StudentInfo): ConsultInput {
  const other = info.other ?? {};
  const selected = studentGoals(info);
  if (!selected.length || new Set(selected).size !== selected.length)
    throw new Error('목표를 하나 이상 중복 없이 선택해 주세요.');
  if (
    !info.studentName.trim() ||
    info.studentName.trim().length > 10 ||
    info.grade === null ||
    gradeCodes[info.grade] === undefined ||
    info.subject === null
  )
    throw new Error('학생 이름과 학년·과목을 확인해 주세요.');
  for (const key of ['grade', 'subject'] as const)
    if (info[key] === '기타' && (!other[key]?.trim() || other[key]!.trim().length > 20))
      throw new Error('기타 학년·과목을 입력해 주세요.');
  if (info.exam.length > 50 || info.memo.length > 2000)
    throw new Error('시험은 50자, 상담 메모는 2,000자까지 입력해 주세요.');
  return {
    studentName: info.studentName.trim(),
    gradeLevel: gradeCodes[info.grade],
    ...(info.grade === '기타' ? { gradeOther: other.grade!.trim() } : {}),
    subject: subjectCodes[info.subject],
    ...(info.subject === '기타' ? { subjectOther: other.subject!.trim() } : {}),
    currentLevel: choice(info.level, levels, other.level),
    goals: studentGoals(info).map((g) => choice(g, goals, other.goal)),
    period: choice(info.period, periods, other.period),
    frequency: choice(info.weekly, frequencies, other.weekly),
    upcomingExam: info.exam.trim(),
    consultMemo: info.memo.trim(),
  };
}
const reverse = (map: Record<string, string>, code: string) =>
  Object.keys(map).find((k) => map[k] === code) ?? null;
/** 과외의 과목 이름을 상담 입력 칩으로 바꿉니다. 여러 과목이면 칩에 있는 첫 과목, 직접 입력한 과목은 기타입니다. */
export function prefillSubject(subjectName: string): {
  subject: StudentInfo['subject'];
  other?: string;
} {
  const names = subjectName
    .split(/[·,/]/)
    .map((v) => v.trim())
    .filter(Boolean);
  const known = names.find((v) => v !== '기타' && Object.hasOwn(subjectCodes, v));
  if (known) return { subject: known as StudentInfo['subject'] };
  return names[0] ? { subject: '기타', other: names[0].slice(0, 20) } : { subject: null };
}
export function restoreConsult(v: ConsultStudent): StudentInfo {
  return {
    studentName: v.studentName,
    grade:
      (Object.keys(gradeCodes).find(
        (k) => gradeCodes[k] === v.gradeLevel,
      ) as StudentInfo['grade']) ?? null,
    subject: reverse(subjectCodes, v.subject) as StudentInfo['subject'],
    level: reverse(levels, v.currentLevel.code) as StudentInfo['level'],
    goals: consultGoals(v).map((g) => {
      const label = reverse(goals, g.code);
      if (!label) throw new Error('저장된 목표를 확인할 수 없어요.');
      return label as NonNullable<StudentInfo['goals']>[number];
    }),
    period: reverse(periods, v.period.code) as StudentInfo['period'],
    weekly: reverse(frequencies, v.frequency.code) as StudentInfo['weekly'],
    name: '',
    exam: v.upcomingExam ?? '',
    memo: v.consultMemo ?? '',
    other: {
      grade: v.gradeOther ?? '',
      subject: v.subjectOther ?? '',
      level: v.currentLevel.other ?? '',
      goal: consultGoals(v).find((g) => g.code === 'OTHER')?.other ?? '',
      period: v.period.other ?? '',
      weekly: v.frequency.other ?? '',
    },
  };
}
export function parseConsult(v: ConsultStudent, id?: number) {
  if (
    !v ||
    !Number.isSafeInteger(v.consultStudentId) ||
    v.consultStudentId < 1 ||
    (id !== undefined && v.consultStudentId !== id) ||
    typeof v.studentName !== 'string' ||
    (v.targetTutoringId != null &&
      (!Number.isSafeInteger(v.targetTutoringId) || v.targetTutoringId < 1)) ||
    typeof v.readOnly !== 'boolean' ||
    ![v.currentLevel, ...consultGoals(v), v.period, v.frequency].every(
      (c) => c && typeof c.code === 'string',
    ) ||
    !(v.gradeLevel === 0 || (v.gradeLevel >= 6 && v.gradeLevel <= 12))
  )
    throw new Error('상담 학생 정보를 확인할 수 없어요.');
  return { ...v, goals: consultGoals(v) };
}
export function parseCurriculum(v: Curriculum, id?: number) {
  if (
    !v ||
    !Number.isSafeInteger(v.curriculumId) ||
    v.curriculumId < 1 ||
    (id !== undefined && v.curriculumId !== id) ||
    !Number.isSafeInteger(v.consultStudentId) ||
    v.consultStudentId < 1 ||
    (v.targetTutoringId != null &&
      (!Number.isSafeInteger(v.targetTutoringId) || v.targetTutoringId < 1)) ||
    typeof v.readOnly !== 'boolean' ||
    !['PENDING', 'DONE', 'FAILED'].includes(v.aiStatus) ||
    typeof v.studentName !== 'string' ||
    !Array.isArray(v.textbooks) ||
    !Array.isArray(v.stages) ||
    !Array.isArray(v.lessonStructure) ||
    !Array.isArray(v.memoReflections) ||
    v.textbooks.some(
      (t) =>
        !Number.isSafeInteger(t.textbookId) ||
        typeof t.name !== 'string' ||
        typeof t.isSelected !== 'boolean',
    ) ||
    v.stages.some((t) => !Number.isSafeInteger(t.sortOrder) || typeof t.content !== 'string') ||
    v.lessonStructure.some((t) => !Number.isFinite(t.minutes) || t.minutes < 0)
  )
    throw new Error('커리큘럼 응답을 확인할 수 없어요.');
  return v;
}

export function consultGoals(v: Pick<ConsultStudent, 'goals' | 'goal'>): Choice[] {
  const selected = v.goals ?? (v.goal ? [v.goal] : []);
  if (
    !Array.isArray(selected) ||
    !selected.length ||
    selected.some((g) => !g || typeof g.code !== 'string') ||
    new Set(selected.map((g) => g.code)).size !== selected.length
  )
    throw new Error('상담 학생 목표를 확인할 수 없어요.');
  return selected;
}
