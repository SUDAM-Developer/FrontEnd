export const payload = () => ({
  preset: { skipped: false, parentUpdateAnswer: 'EVERY_SESSION' },
  student: { name: '저장학생', gradeLevel: 8, subjects: ['MATH'] },
  textbooks: [
    { name: '서버 교재 1', progressUnit: 'UNIT', startPosition: 3 },
    { name: '서버 교재 2', progressUnit: 'PAGE', startPosition: 40 },
  ],
  schedules: [{ dayOfWeek: 1, startTime: '18:00', endTime: '19:30' }],
  policy: { settlementSessionCount: 8, paymentTiming: 'PREPAID', tuitionFee: 400000 },
  account: {
    bankCode: '020',
    bankName: '우리은행',
    accountNumber: '1002123456789',
    accountHolder: '최수민',
  },
  settings: {
    parentUpdateFrequency: 'EVERY_SESSION',
    homeworkNotifyEnabled: true,
    unpaidReminderEnabled: true,
  },
  invite: {
    parents: [
      { phone: '01012345678', label: 'MOTHER' },
      { phone: '01099998888', label: 'FATHER' },
    ],
    studentPhone: '01044445555',
  },
});
export const savedDraft = (status = 'APPROVED') => ({
  draftId: 25,
  studentName: '저장학생',
  status,
  paymentRequestId: 41,
  savedAt: '2026-12-15T02:00:00',
  payload: payload(),
});
export const checkout = () => ({
  product: 'SUBSCRIPTION',
  productName: '서버 구독',
  amount: 7900,
  depositorName: '최수민',
  account: { bankName: '우리은행', accountNumber: '1002-123-456789', accountHolder: '수담' },
  introUnlocked: false,
  bundleUpgradeAmount: null,
  pendingRequestId: null,
});
export const payment = () => ({
  paymentRequestId: 41,
  product: 'SUBSCRIPTION',
  productName: '서버 구독',
  amount: 7900,
  depositorName: '최수민',
  status: 'PENDING',
  requestedAt: '2026-12-15T02:00:00',
  processedAt: null,
});
