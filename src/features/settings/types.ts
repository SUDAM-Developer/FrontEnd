export type IntroductionStatus = 'none' | 'diagnosed' | 'pending' | 'open' | 'unknown';

/** 설정 화면 표시 모델. 값이 없는 선택 항목은 줄 자체를 표시하지 않습니다. */
export type SettingsView = {
  name: string;
  subjects: string[];
  introduction: IntroductionStatus;
  curriculum: { label: string; active: boolean };
  /** 이용권 1개월 연장을 아직 쓰지 않은 경우에만 true */
  canExtendCurriculum?: boolean;
  subscriptionLabel: string;
  /** 승인 대기 건수 또는 전체 입금 내역 건수. 불러오지 못했으면 없습니다. */
  depositLabel?: string;
  pushEnabled: boolean;
  /** 보낸 기록 수. 불러오지 못했으면 없습니다. */
  sentCount?: number;
};

/** 탈퇴 전에 알려 줄 입금 확인 대기 교육비 */
export type PendingPayment = { studentName: string; amount: number };
export type WithdrawalCheck = {
  /** 입금 확인 대기 중인 교육비 건수와 내역 */
  pendingCount: number;
  payments: PendingPayment[];
  /** 수담에 보낸 결제가 승인 대기 중 */
  hasPendingPayment: boolean;
  hasActiveSubscription: boolean;
  hasAvailablePass: boolean;
};
