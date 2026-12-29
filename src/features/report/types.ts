import type { ApiReportCommentResponse } from '@/apis/models';
/** created: 리포트 생성됨, sent: 학부모에게 발송 완료 */
export type ReportStatus = 'created' | 'sent' | 'scheduled' | 'failed';

/** API 응답을 화면에서 사용할 형식으로 변환한 모델입니다. */
export type ReportItem = {
  id: string;
  studentName: string;
  /** 정산 월 (1~12) */
  settlementMonth: string;
  periodStart?: string;
  periodEnd?: string;
  status: ReportStatus;
  /** 학부모가 열람한 일시. 발송 완료 후 열람했을 때만 있습니다. */
  parentReadAt?: string;
};

export type ReportData = {
  reports: ReportItem[];
};

/** 목록 탭. unsent에는 발송 예약·발송 실패도 들어갑니다. */
export type ReportFilter = 'all' | 'unsent' | 'sent';

export const reportFilters: { value: ReportFilter; label: string }[] = [
  { value: 'all', label: '전체' },
  { value: 'unsent', label: '발송 전' },
  { value: 'sent', label: '발송완료' },
];

export type ReportState =
  | { status: 'loading' }
  | { status: 'ready'; data: ReportData }
  | { status: 'error'; message: string }
  | { status: 'unavailable' };

export const reportStatusLabel: Record<ReportStatus, string> = {
  created: '발송 전',
  sent: '발송 완료',
  scheduled: '발송 예약',
  failed: '발송 실패',
};

function parseDate(value: string) {
  const [year, month, day] = value.slice(0, 10).split('-').map(Number);
  return { year, month, day };
}

/** 2026-09-15, 2026-10-13 → "9월 15일 – 10월 13일" (separator로 가운데 기호를 바꿉니다) */
export function formatPeriod(start: string, end: string, separator = '–') {
  const a = parseDate(start);
  const b = parseDate(end);
  return `${a.month}월 ${a.day}일 ${separator} ${b.month}월 ${b.day}일`;
}

/** 2026-10-14T21:04 → "10/14" */
export function formatReadAt(value: string) {
  const { month, day } = parseDate(value);
  return `${month}/${day}`;
}

/** 이해도 평균 */
export type Understanding = '상' | '중' | '하';

/** 서버의 상세·코멘트·교육비 응답을 합친 화면 모델입니다. */
export type ReportDetail = {
  id: string;
  studentName: string;
  teacherName: string;
  /** sent면 발송 완료 리포트로, 읽기 전용으로 보여 줍니다. */
  status: ReportStatus;
  /** 학부모에게 보낸 일시 (ISO datetime). 발송 완료일 때만 있습니다. */
  sentAt?: string;
  /** 학부모가 열람한 일시 (ISO datetime). 열람 전이면 없습니다. */
  parentReadAt?: string;
  /** 이번 정산에서 마친 수업 회차 수 (제목 "N회차 수업을 마쳤어요") */
  sessionCount: number;
  periodStart: string;
  periodEnd: string;
  stats: {
    completedSessions: number;
    totalSessions: number;
    cancelledSessions: number;
    /** 숙제 수행률 (0~100) */
    homeworkRate: number | null;
    understanding: Understanding | null;
  };
  progress: { textbook: string; startLesson: string; currentLesson: string }[];
  comment: {
    /** AI가 만든 선생님 코멘트 초안 */
    draft: string;
    source?: string;
    generationStatus?: ApiReportCommentResponse['aiStatus'];
    memoCount?: number;
    recordChanged?: boolean;
    /** 선생님 메모(original)와 AI가 부드럽게 바꾼 문장 */
    softened: { original: string; softened: string }[];
    reviewed?: boolean;
    /** AI가 아직 초안을 만드는 중이라 보여 줄 코멘트가 없는 상태 */
    drafting: boolean;
  };
  fee: {
    total: number;
    paymentTiming?: 'PREPAID' | 'POSTPAID';
    settlementSessionCount?: number;
    /** 지난 청구 잔액. 이번 교육비에 합산하지 않습니다. */
    previousUnpaidAmount?: number;
    /** 예: "8회차 · 선불 · 9월 14일 사이클" */
    setting: string;
    /** 서버에 저장된 마지막 수정 사유 */
    editReason?: string;
    countedSessions: number | null;
    /** 교육비 수정 전 서버 자동 계산 금액입니다. */
    calculatedAmount?: number;
    calculationNote?: string;
    unitPrice: number;
    /** 예: "없음 · 차감 없음" */
    cancellation: string;
    /** 예: "국민 ****1492 한서윤" */
    account: string;
  } | null;
};

/** 교육비 수정 내용. 수정 전·후 금액과 사유를 함께 저장합니다. */
export type FeeEdit = { previousTotal: number; total: number; reason: string };

/** 2026-10-01T09:00 → "10월 1일 오전 9:00" */
export function formatDateTime(value: string) {
  const { month, day } = parseDate(value);
  const [hour, minute] = value.slice(11, 16).split(':').map(Number);
  const period = hour < 12 ? '오전' : '오후';
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${month}월 ${day}일 ${period} ${hour12}:${String(minute).padStart(2, '0')}`;
}

/** 2026-09-14 → "9월 14일" */
export function formatMonthDay(value: string) {
  const { month, day } = parseDate(value);
  return `${month}월 ${day}일`;
}

/** 세 글자 한글 이름만 성을 뗍니다. 박지후 → 지후. 두·네 글자 이름은 성을 구분하기 어려워 그대로 둡니다. */
export const givenName = (name: string) => (/^[가-힣]{3}$/.test(name) ? name.slice(1) : name);

/** 300000 → "300,000원" */
export const formatWon = (value: number) => `${value.toLocaleString('ko-KR')}원`;
