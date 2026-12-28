import type { ApiParentResponse } from '@/apis/models';
export type InvoiceStatus = 'PENDING' | 'CONFIRM_REQUESTED' | 'PARTIAL' | 'PAID' | 'CANCELED';
export type IncomeInvoice = {
  id: string;
  studentName: string;
  sessionCount?: number;
  invoiceName?: string;
  parents?: ApiParentResponse[];
  status?: InvoiceStatus;
  canceled?: boolean;
  statusLine?: string;
  statusLineType?: string;
  statusAt?: string | null;
  balance?: number;
  billedAmount: number;
  receivedAmount: number;
  parentReportedAt?: string;
  reminderText?: string;
  noticeResent?: boolean;
};
export type IncomeData = {
  summary: { expectedAmount: number; receivedAmount: number; outstandingAmount: number };
  invoices: IncomeInvoice[];
};
export type IncomeState =
  | { status: 'loading' }
  | { status: 'ready'; data: IncomeData }
  | { status: 'error'; message: string }
  | { status: 'unavailable' };
export type IncomeFilter = 'all' | 'confirmation' | 'unpaid' | 'partial' | 'paid';
export const incomeFilters = [
  { id: 'all', label: '전체' },
  { id: 'confirmation', label: '확인 필요' },
  { id: 'unpaid', label: '미입금' },
  { id: 'partial', label: '일부 입금' },
  { id: 'paid', label: '입금 완료' },
] as const;
export type IncomeGroup = Exclude<IncomeFilter, 'all'>;
export function invoiceGroup(invoice: IncomeInvoice): IncomeGroup | null {
  if (invoice.canceled || invoice.status === 'CANCELED') return null;
  if (invoice.status === 'CONFIRM_REQUESTED') return 'confirmation';
  if (invoice.status === 'PAID') return 'paid';
  if (invoice.status === 'PARTIAL') return 'partial';
  if (invoice.status === 'PENDING') return 'unpaid';
  if (invoice.receivedAmount >= invoice.billedAmount) return 'paid';
  if (invoice.receivedAmount > 0) return 'partial';
  return invoice.parentReportedAt ? 'confirmation' : 'unpaid';
}
export const groupLabel: Record<IncomeGroup, string> = {
  confirmation: '확인 필요',
  unpaid: '미입금',
  partial: '일부 입금',
  paid: '입금 완료',
};
export const remainingAmount = (invoice: IncomeInvoice) =>
  Math.max(0, invoice.balance ?? invoice.billedAmount - invoice.receivedAmount);
/** 입력은 현재 받은 총액, 서버 payments.amount는 이번에 확인하는 추가분입니다. */
export function partialPaymentDelta(invoice: IncomeInvoice, total: number) {
  if (
    !Number.isSafeInteger(total) ||
    total <= invoice.receivedAmount ||
    total >= invoice.billedAmount
  )
    return null;
  return total - invoice.receivedAmount;
}
export function paymentStatus(invoice: IncomeInvoice) {
  const group = invoiceGroup(invoice);
  return group ? groupLabel[group] : '취소됨';
}
export function won(value: number) {
  return `${new Intl.NumberFormat('ko-KR').format(value)}원`;
}
/** 서버의 한국 LocalDateTime 또는 오프셋이 포함된 날짜를 표시합니다. */
export function paymentTime(value?: string | null, relative = false) {
  if (!value) return '';
  const date = new Date(/(?:Z|[+-]\d\d:\d\d)$/.test(value) ? value : `${value}+09:00`);
  if (!Number.isFinite(date.getTime())) return '';
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).formatToParts(date);
  const part = (name: string) => parts.find((item) => item.type === name)?.value ?? '';
  const dateText = `${part('year')}/${part('month')}/${part('day')}`;
  const todayParts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const todayPart = (name: string) => todayParts.find((item) => item.type === name)?.value ?? '';
  const today = `${todayPart('year')}-${todayPart('month')}-${todayPart('day')}`;
  const prefix = relative && dateText.replaceAll('/', '-') === today ? '오늘' : dateText;
  return `${prefix} ${part('dayPeriod') === 'AM' ? '오전' : '오후'} ${part('hour')}:${part('minute')}`;
}

/** 입금 안내는 입금 처리와 분리하며 완납·취소 청구에는 제공하지 않습니다. */
export function canSharePaymentReminder(invoice: IncomeInvoice) {
  const group = invoiceGroup(invoice);
  return group !== null && group !== 'paid' && remainingAmount(invoice) > 0;
}

export function paymentReminderText(invoice: IncomeInvoice) {
  const name = invoice.invoiceName?.trim() || '교육비';
  return `${invoice.studentName} 학부모님, ${name} 미입금액은 ${won(remainingAmount(invoice))}입니다. 확인 후 선생님께 입금 부탁드립니다.`;
}
