export type Frequency = 'EVERY_SESSION' | 'AT_SETTLEMENT' | 'NONE';
export type SharingSettings = {
  parentUpdateFrequency: Frequency;
  homeworkNotifyEnabled: boolean;
  unpaidReminderEnabled: boolean;
};
export type Policy = {
  policyId: number;
  settlementSessionCount: number;
  paymentTiming: 'PREPAID' | 'POSTPAID';
  tuitionFee: number;
  unitPrice: number;
  sameDayCancelRecognized: boolean;
  account: { bankName: string; accountNumber: string; accountHolder: string };
};
export type ScheduledPolicy = {
  policyId: number;
  effectiveCycleNo: number;
  effectiveFromDate: string | null;
  tuitionFee: number;
  unitPrice: number;
};
export type EndPreview = {
  recognizedCount: number;
  settlementSessionCount: number;
  unitPrice: number;
  paymentTiming: 'PREPAID' | 'POSTPAID';
  finalAmount: number;
  refundableAmount: number;
  prepaidPaid: boolean;
};
export type StudentDetail = {
  tutoringId: number;
  status: 'ACTIVE' | 'ENDED';
  endedAt: string | null;
  student: {
    name: string;
    gradeLevel: number;
    gradeLabel: string;
    gradeOther: string | null;
    subjectName: string;
    needsGuardianConsent: boolean;
  };
  cycle: { cycleNo: number; recognizedCount: number; settlementSessionCount: number };
  currentPolicy: Policy;
  scheduledPolicy: ScheduledPolicy | null;
  policyHistory: {
    policyId: number;
    effectiveCycleNo: number;
    effectiveFromDate: string | null;
    settlementSessionCount: number;
    paymentTiming: 'PREPAID' | 'POSTPAID';
    tuitionFee: number;
    scheduled: boolean;
  }[];
  textbooks: {
    textbookId: number;
    name: string;
    progressUnit: 'UNIT' | 'SECTION' | 'CHAPTER' | 'PAGE' | 'ROUND' | 'CUSTOM';
    customUnitLabel: string | null;
    lastPosition: number;
    ended: boolean;
  }[];
  curriculum: {
    curriculumId: number;
    linked?: boolean;
    goalLine: string;
    periodLabel: string;
    frequencyLabel: string;
  } | null;
  curriculumDraft?: { consultStudentId: number } | null;
  settings: SharingSettings;
  receivers: {
    participantId: number;
    role: 'PARENT' | 'STUDENT';
    label: 'MOTHER' | 'FATHER' | 'GUARDIAN';
    receiveStatus: string;
  }[];
  schedules: { scheduleId: number; dayOfWeek: number; startTime: string; endTime: string }[];
  upcoming: {
    nextLesson: {
      date: string;
      startTime: string;
      endTime: string;
      sessionType: string;
      timeChanged: boolean;
    } | null;
    makeup: {
      makeupRequestId: number;
      status: string;
      selectedDate: string | null;
      selectedStartTime: string | null;
    } | null;
  } | null;
  endPreview: EndPreview | null;
};
export const frequencies: Record<Frequency, string> = {
  EVERY_SESSION: '매 수업 후',
  AT_SETTLEMENT: '정산 때만',
  NONE: '보내지 않음',
};
export const receiveLabels: Record<string, string> = {
  LINK_REVOKED: '링크 끔',
  NOT_RECEIVING: '수신 안 함',
  APP: '앱 수신',
  NOT_INVITED: '초대 전',
  GUARDIAN_CONSENT_PENDING: '보호자 동의 대기',
  CONSENT_REJECTED: '동의 거절',
  INVITE_PENDING: '초대 대기',
  LINK: '링크 수신',
};
export function positiveId(value: unknown): string {
  if (
    typeof value !== 'string' ||
    !/^[1-9]\d*$/.test(value) ||
    !Number.isSafeInteger(Number(value))
  )
    throw new Error('학생 또는 이용권 주소를 확인해 주세요.');
  return value;
}
const nonnegative = (v: unknown) => Number.isSafeInteger(v) && (v as number) >= 0;
export function parseSettings(v: SharingSettings) {
  if (
    !v ||
    !Object.hasOwn(frequencies, v.parentUpdateFrequency) ||
    typeof v.homeworkNotifyEnabled !== 'boolean' ||
    typeof v.unpaidReminderEnabled !== 'boolean'
  )
    throw new Error('공유 설정을 확인할 수 없어요.');
  return v;
}
export function tuitionValue(text: string) {
  if (
    !/^\d+$/.test(text) ||
    !Number.isSafeInteger(Number(text)) ||
    Number(text) < 10000 ||
    Number(text) > 10000000
  )
    throw new Error('수업료는 10,000원부터 10,000,000원까지 입력해 주세요.');
  return Number(text);
}
export function parseDetail(v: StudentDetail, id: string): StudentDetail {
  if (
    !v ||
    v.tutoringId !== Number(id) ||
    !['ACTIVE', 'ENDED'].includes(v.status) ||
    !v.student?.name ||
    !v.student.gradeLabel ||
    !v.student.subjectName ||
    !v.cycle ||
    ![v.cycle.cycleNo, v.cycle.recognizedCount, v.cycle.settlementSessionCount].every(
      nonnegative,
    ) ||
    !v.currentPolicy ||
    !['PREPAID', 'POSTPAID'].includes(v.currentPolicy.paymentTiming) ||
    ![
      v.currentPolicy.tuitionFee,
      v.currentPolicy.unitPrice,
      v.currentPolicy.settlementSessionCount,
    ].every(nonnegative) ||
    !v.currentPolicy.account?.bankName ||
    !v.currentPolicy.account.accountNumber ||
    !v.currentPolicy.account.accountHolder ||
    !Array.isArray(v.textbooks) ||
    !Array.isArray(v.receivers) ||
    !Array.isArray(v.schedules) ||
    !Array.isArray(v.policyHistory) ||
    v.schedules.some(
      (s) =>
        !Number.isInteger(s.dayOfWeek) ||
        s.dayOfWeek < 1 ||
        s.dayOfWeek > 7 ||
        !/^\d{2}:\d{2}/.test(s.startTime) ||
        !/^\d{2}:\d{2}/.test(s.endTime),
    ) ||
    v.textbooks.some((t) => !t.name || !nonnegative(t.lastPosition))
  )
    throw new Error('학생 상세 정보를 확인할 수 없어요. 다시 불러와 주세요.');
  if (
    (v.curriculumDraft != null &&
      (!Number.isSafeInteger(v.curriculumDraft.consultStudentId) ||
        v.curriculumDraft.consultStudentId < 1)) ||
    (v.curriculum?.linked != null && typeof v.curriculum.linked !== 'boolean')
  )
    throw new Error('준비 중인 커리큘럼을 확인할 수 없어요.');
  parseSettings(v.settings);
  if (
    v.endPreview &&
    (!['PREPAID', 'POSTPAID'].includes(v.endPreview.paymentTiming) ||
      typeof v.endPreview.prepaidPaid !== 'boolean' ||
      ![
        v.endPreview.recognizedCount,
        v.endPreview.settlementSessionCount,
        v.endPreview.unitPrice,
        v.endPreview.finalAmount,
        v.endPreview.refundableAmount,
      ].every(nonnegative))
  )
    throw new Error('수업 종료 정산 정보를 확인할 수 없어요.');
  return v;
}
export function endSummary(v: EndPreview) {
  const won = (n: number) => n.toLocaleString('ko-KR') + '원';
  return v.paymentTiming === 'PREPAID' && v.prepaidPaid
    ? `선불 ${v.settlementSessionCount}회 중 ${v.recognizedCount}회를 진행했어요. 환불할 금액 ${won(v.refundableAmount)}은 앱 밖에서 직접 돌려드려야 해요.`
    : `인정 ${v.recognizedCount}회 × 회당 ${won(v.unitPrice)} · 마지막 교육비 ${won(v.finalAmount)}`;
}

/** 진도 단위 표시 이름. CUSTOM 은 교재마다 직접 입력한 이름을 씁니다. */
export const unitLabels: Record<string, string> = {
  UNIT: 'Unit',
  SECTION: '단원',
  CHAPTER: 'Chapter',
  PAGE: 'Page',
  ROUND: '회',
  CUSTOM: '',
};

/** 새 학생을 만든 경우에만 초대를 제안합니다. 번호 변경·보호자 동의 대상·폐기 링크는 제외합니다. */
export function newStudentInvite(
  previous: StudentDetail['receivers'],
  latest: StudentDetail,
  participantId: number,
) {
  if (previous.some((r) => r.role === 'STUDENT') || latest.student.needsGuardianConsent !== false)
    return null;
  const receiver = latest.receivers.find(
    (r) =>
      r.participantId === participantId &&
      r.role === 'STUDENT' &&
      r.receiveStatus !== 'LINK_REVOKED',
  );
  return receiver ? { participantId, role: 'STUDENT' as const } : null;
}
