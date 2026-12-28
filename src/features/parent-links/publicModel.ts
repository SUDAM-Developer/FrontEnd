/** 학부모 공개 응답은 표시할 필드만 검증·선택합니다. */
export type PublicTutoring = {
  tutoringStatus: 'ACTIVE' | 'ENDED';
  header: { teacherName: string; subjects: string; studentName: string };
  upcoming: { type: string; date: string; startTime: string | null; category: string | null }[];
};
export type ParentTutoring = PublicTutoring & {
  plan: {
    periodLabel: string;
    frequencyLabel: string;
    totalLessons: number;
    goalLine: string;
    textbooks: { main: string | null; sub: string | null };
    stages: { sortOrder: number; periodLabel: string; name: string; content: string }[];
    teacherIntro: string | null;
    editedAt: string | null;
  } | null;
  info: {
    schedules: { dayOfWeek: number; startTime: string; endTime: string }[];
    textbooks: { name: string; start?: string }[];
    settlementSessionCount: number;
    paymentTiming: 'PREPAID' | 'POSTPAID';
  };
  homeworkConsent: { visible: boolean; agreed: boolean };
};
export type ParentInvoice = {
  invoiceId: number;
  invoiceName: string;
  studentName: string;
  teacherName: string;
  amount: number;
  paymentTiming: 'PREPAID' | 'POSTPAID';
  settlementSessionCount: number;
  adjustmentReason: string | null;
  status: 'PENDING' | 'CONFIRM_REQUESTED' | 'PARTIAL' | 'PAID' | 'CANCELED';
  paidAmount: number;
  balance: number;
  previousUnpaidAmount?: number;
  confirmRequestedAt: string | null;
  account: { bankName: string; accountNumber: string; accountHolder: string };
};
function object(v: unknown): Record<string, unknown> {
  if (!v || typeof v !== 'object' || Array.isArray(v))
    throw new Error('링크 정보를 확인할 수 없어요. 선생님께 문의해 주세요.');
  return v as Record<string, unknown>;
}
function text(v: unknown) {
  if (typeof v !== 'string' || !v.trim()) throw new Error('안내 정보를 확인할 수 없어요.');
  return v;
}
function integer(v: unknown, min = 0) {
  if (!Number.isSafeInteger(v) || (v as number) < min)
    throw new Error('안내 숫자를 확인할 수 없어요.');
  return v as number;
}
function list(v: unknown) {
  if (!Array.isArray(v)) throw new Error('안내 목록을 확인할 수 없어요.');
  return v as unknown[];
}
function bool(v: unknown) {
  if (typeof v !== 'boolean') throw new Error('안내 상태를 확인할 수 없어요.');
  return v;
}
function timing(v: unknown) {
  if (v !== 'PREPAID' && v !== 'POSTPAID') throw new Error('정산 방식을 확인할 수 없어요.');
  return v;
}
function time(v: unknown) {
  const t = text(v);
  if (!/^([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d+)?)?$/.test(t))
    throw new Error('수업 시간을 확인할 수 없어요.');
  return t;
}
function date(v: unknown) {
  const d = text(v);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || new Date(d + 'T00:00:00Z').toISOString().slice(0, 10) !== d)
    throw new Error('수업 날짜를 확인할 수 없어요.');
  return d;
}
const progressUnits = new Map([
  ['UNIT', 'Unit'],
  ['SECTION', '단원'],
  ['CHAPTER', 'Chapter'],
  ['PAGE', 'p'],
  ['ROUND', '회'],
]);
function nullableText(v: unknown) {
  if (v == null) return null;
  if (typeof v !== 'string') throw new Error('안내 문구를 확인할 수 없어요.');
  return v;
}
/** 공개 링크 응답에서 화면에 필요한 공통 필드만 선택합니다. */
export function parsePublicTutoring(value: unknown): PublicTutoring {
  const v = object(value);
  const h = object(v.header);
  if (v.tutoringStatus !== 'ACTIVE' && v.tutoringStatus !== 'ENDED')
    throw new Error('과외 상태를 확인할 수 없어요.');
  return {
    tutoringStatus: v.tutoringStatus,
    header: {
      teacherName: text(h.teacherName),
      subjects: text(h.subjects),
      studentName: text(h.studentName),
    },
    // Swagger Upcoming 이름 충돌은 실제 ParentTutoringResponse.Upcoming DTO로 확인했습니다.
    upcoming: list(v.upcoming).map((value) => {
      const u = object(value);
      return {
        type: text(u.type),
        date: date(u.date),
        startTime: u.type === 'SHARED_EVENT' ? null : time(u.startTime),
        category: nullableText(u.category),
      };
    }),
  };
}
export function parseParentTutoring(value: unknown): ParentTutoring {
  const v = object(value),
    i = object(v.info),
    c = object(v.homeworkConsent);
  return {
    ...parsePublicTutoring(v),
    plan:
      v.plan == null
        ? null
        : (() => {
            const p = object(v.plan),
              books = object(p.textbooks);
            return {
              periodLabel: text(p.periodLabel),
              frequencyLabel: text(p.frequencyLabel),
              totalLessons: integer(p.totalLessons, 1),
              goalLine: text(p.goalLine),
              textbooks: { main: nullableText(books.main), sub: nullableText(books.sub) },
              stages: list(p.stages).map((value) => {
                const stage = object(value);
                return {
                  sortOrder: integer(stage.sortOrder, 1),
                  periodLabel: text(stage.periodLabel),
                  name: text(stage.name),
                  content: text(stage.content),
                };
              }),
              teacherIntro: nullableText(p.teacherIntro),
              editedAt: nullableText(p.editedAt),
            };
          })(),
    info: {
      schedules: list(i.schedules).map((value) => {
        const s = object(value);
        const day = integer(s.dayOfWeek, 1);
        if (day > 7) throw new Error('수업 요일을 확인할 수 없어요.');
        return { dayOfWeek: day, startTime: time(s.startTime), endTime: time(s.endTime) };
      }),
      textbooks: list(i.textbooks).map((value) => {
        const book = object(value);
        const name = text(book.name);
        if (book.startPosition == null) return { name };
        const unit =
          book.progressUnit === 'CUSTOM'
            ? nullableText(book.customUnitLabel)
            : progressUnits.get(String(book.progressUnit));
        if (!unit?.trim()) throw new Error('교재 진도 단위를 확인할 수 없어요.');
        const position = integer(book.startPosition);
        return {
          name,
          start: ['UNIT', 'CHAPTER'].includes(String(book.progressUnit))
            ? `${unit} ${position}`
            : `${position}${unit}`,
        };
      }),
      settlementSessionCount: integer(i.settlementSessionCount, 1),
      paymentTiming: timing(i.paymentTiming),
    },
    homeworkConsent: { visible: bool(c.visible), agreed: bool(c.agreed) },
  };
}
export function parseParentInvoice(value: unknown, id: string): ParentInvoice {
  const v = object(value),
    a = object(v.account);
  if (String(integer(v.invoiceId, 1)) !== id)
    throw new Error('다른 교육비 안내가 반환됐어요. 선생님께 문의해 주세요.');
  if (!['PENDING', 'CONFIRM_REQUESTED', 'PARTIAL', 'PAID', 'CANCELED'].includes(String(v.status)))
    throw new Error('입금 상태를 확인할 수 없어요.');
  const accountNumber = text(a.accountNumber);
  if (!/^(?=(?:\D*\d){10,14}\D*$)[0-9-]+$/.test(accountNumber))
    throw new Error('입금 계좌를 확인할 수 없어요.');
  return {
    invoiceId: integer(v.invoiceId, 1),
    invoiceName: text(v.invoiceName),
    studentName: text(v.studentName),
    teacherName: text(v.teacherName),
    amount: integer(v.amount),
    paymentTiming: timing(v.paymentTiming),
    settlementSessionCount: integer(v.settlementSessionCount, 1),
    adjustmentReason: nullableText(v.adjustmentReason),
    status: v.status as ParentInvoice['status'],
    paidAmount: integer(v.paidAmount),
    previousUnpaidAmount:
      v.previousUnpaidAmount == null ? undefined : integer(v.previousUnpaidAmount),
    balance: integer(v.balance, Number.MIN_SAFE_INTEGER),
    confirmRequestedAt: nullableText(v.confirmRequestedAt),
    account: { bankName: text(a.bankName), accountNumber, accountHolder: text(a.accountHolder) },
  };
}
export const mayRequestConfirmation = (v: ParentInvoice) =>
  ['PENDING', 'PARTIAL'].includes(v.status) && v.balance > 0;
