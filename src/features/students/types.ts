/** 구독 입금을 확인하는 동안 저장해 둔 과외. pending: 확인 중, approved: 승인, rejected: 반려 */
export type DraftStatus = 'pending' | 'approved' | 'rejected' | 'paymentRequired';

export type StudentDraft = {
  id: string;
  studentName: string;
  /** 예: "고1 · 영어" */
  description?: string;
  status: DraftStatus;
};

export type Student = {
  id: string;
  name: string;
  /** 예: "고1 · 영어" */
  description: string;
  /** 예: ["월 · 수 · 금 18:00"]. 시작 시각이 다르면 줄을 나눕니다. */
  schedules: string[];
  completedSessions: number;
  totalSessions: number;
  /** 학부모가 한 명이라도 수신에 동의했는지 */
  parentAccepted: boolean;
};

export type StudentsData = { drafts: StudentDraft[]; students: Student[]; draftError?: string };

export type StudentsState =
  | { status: 'loading' }
  | { status: 'ready'; data: StudentsData }
  | { status: 'error'; message: string };

/**
 * origin: 신규 학생 / 기존 학생으로 묶습니다. (Figma 2101:29519)
 * status: 승인 대기 / 승인 완료 / 수업 중으로 묶고 인원을 함께 보여 줍니다. (Figma 2053:48191)
 */
export type StudentGrouping = 'origin' | 'status';
