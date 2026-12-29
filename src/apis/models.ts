/** Swagger의 서버 응답 모델. 화면 모델로 변환한 뒤 사용합니다. */
export type ApiPeriod = { startDate: string; endDate: string };

export type ApiUnderstanding = { high: number; medium: number; low: number };

export type ApiStats = {
  completedCount: number;
  targetCount: number;
  canceledCount: number;
  homeworkRate: number | null;
  prevHomeworkRate: number | null;
  understanding: ApiUnderstanding;
};

export type ApiProgress = {
  textbookName: string;
  startLabel: string;
  endLabel: string;
  textbookStatus: 'ACTIVE' | 'ADDED' | 'ENDED';
};

export type ApiParentResponse = { participantId: number; label: 'MOTHER' | 'FATHER' | 'GUARDIAN' };

export type ApiReportResponse = {
  reportId: number;
  status: 'GENERATED' | 'SCHEDULED' | 'SENT' | 'FAILED';
  studentName: string;
  period: ApiPeriod;
  stats: ApiStats;
  progress: ApiProgress[];
  understandingLevel: 'HIGH' | 'MEDIUM' | 'LOW' | null;
  parents: ApiParentResponse[];
};

export type ApiReportInvoiceResponse = {
  invoiceId: number;
  paymentTiming: 'PREPAID' | 'POSTPAID';
  settlementSessionCnt: number;
  billedCycleStartDate: string | null;
  unitPrice: number;
  canceledCount: number;
  deductionAmount: number;
  calculatedAmount: number;
  amount: number;
  adjustmentReason?: string | null;
  previousUnpaidAmount?: number;
  recognizedCount: number | null;
  bankCode: string | null;
  bankName: string;
  /** 청구 시점의 계좌번호. 이전 응답에는 없을 수 있습니다. */
  accountNumber?: string;
  accountLast4: string;
  accountHolder: string;
};

export type ApiSoftenedSentence = { original: string; softened: string };

export type ApiReportCommentResponse = {
  comment: string | null;
  commentSource: 'AI_DRAFT' | 'AI_EDITED' | 'TEACHER' | null;
  reviewed: boolean;
  aiStatus: 'PENDING' | 'DONE' | 'FAILED' | 'SKIPPED' | null;
  memoCount?: number;
  recordChanged?: boolean;
  softenedSentences: ApiSoftenedSentence[];
};

export type ApiSummary = { totalAmount: number; paidAmount: number; unpaidAmount: number };

export type ApiStatusLine = {
  type: 'PARENT_CONFIRMED' | 'PARTIAL_PAID' | 'RESENT' | 'REMINDER_SCHEDULED' | 'NOT_SENT' | 'NONE';
  at: string;
};

export type ApiInvoiceItemResponse = {
  invoiceId: number;
  tutoringId: number;
  studentName: string;
  invoiceName: string;
  amount: number;
  paidAmount: number;
  balance: number;
  previousUnpaidAmount: number;
  status: 'PENDING' | 'CONFIRM_REQUESTED' | 'PARTIAL' | 'PAID' | 'CANCELED';
  statusLine: ApiStatusLine;
  reportId: number;
  notifiedAt: string;
  createdAt: string;
  parents: ApiParentResponse[];
};

export type ApiInvoiceListResponse = {
  confirmRequestedCount: number;
  unpaidCount: number;
  summary: ApiSummary;
  items: ApiInvoiceItemResponse[];
};

export type ApiPaymentConfirmResponse = {
  paymentId: number;
  appliedAmount: number;
  item: ApiInvoiceItemResponse;
};

export type ApiReportSendResponse = {
  reportId: number;
  status: 'GENERATED' | 'SCHEDULED' | 'SENT' | 'FAILED';
  sentAt: string;
};

export type ApiSubjectItem = {
  code: 'ENGLISH' | 'MATH' | 'KOREAN' | 'SCIENCE' | 'SOCIAL' | 'OTHER';
  name: string;
};

export type ApiProfile = { name: string; subjects: ApiSubjectItem[] };

export type ApiAccount = { provider: 'KAKAO' };

export type ApiIntro = { status: string; unlockedAt: string | null };

export type ApiCurriculumPass = {
  items?: import('@/features/curriculum/model').CurriculumPass[];
  availableCount: number;
  nearestExpiresAt: string | null;
  hasPendingRequest: boolean;
};

export type ApiSubscription = {
  status: string;
  nextBillingOn: string | null;
  hasPendingRequest: boolean;
};

export type ApiNotification = { sentCount: number; pushEnabled: boolean };

export type ApiSettingsResponse = {
  profile: ApiProfile;
  account: ApiAccount;
  intro: ApiIntro;
  curriculumPass: ApiCurriculumPass;
  subscription: ApiSubscription;
  notification: ApiNotification;
};

export type ApiShareResponse = {
  shareId: number;
  url: string;
  title: string;
  description: string;
  buttonTitle: string | null;
};

/** BackEnd dev의 ReportDeliveryListResponse.Item에서 확인한 목록 응답입니다. */
export type ApiReportDeliveryItem = {
  reportId: number;
  tutoringId: number;
  studentName: string;
  settlementMonth: string;
  period?: ApiPeriod | null;
  status: ApiReportResponse['status'];
  sentAt: string | null;
  viewedAt: string | null;
  createdAt: string;
};

/** BackEnd dev의 TutoringListResponse.Item에서 확인한 학생 카드 응답입니다. */
export type ApiTutoringItem = {
  tutoringId: number;
  studentName: string;
  subjectName: string;
  gradeLevel: number;
  gradeLabel: string;
  status: 'ACTIVE' | 'ENDED';
  /** dayOfWeek: 1(월)~7(일), 시각은 HH:mm */
  schedules: { dayOfWeek: number; startTime: string; endTime: string }[];
  cycle: { cycleNo: number; recognizedCount: number; settlementSessionCount: number };
  parentStatus: 'ACCEPTED' | 'PENDING';
};

export type ApiTutoringListResponse = { activeCount: number; items: ApiTutoringItem[] };
