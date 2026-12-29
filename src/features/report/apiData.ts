import { ApiError } from '@/apis/client';
import { getMe } from '@/apis/auth';
import { getReport, getReportComment, getReportDeliveries, getReportInvoice } from '@/apis/reports';
import type {
  ApiReportCommentResponse,
  ApiReportInvoiceResponse,
  ApiReportResponse,
} from '@/apis/models';
import { formatMonthDay } from './types';
import type { ReportData, ReportDetail, ReportItem, ReportStatus } from './types';
export function reportStatus(value: string): ReportStatus {
  const statuses: Record<string, ReportStatus> = {
    GENERATED: 'created',
    SENT: 'sent',
    SCHEDULED: 'scheduled',
    FAILED: 'failed',
  };
  if (!(value in statuses)) throw new Error('리포트 발송 상태를 확인할 수 없어요.');
  return statuses[value];
}
export function invoiceFee(invoice: ApiReportInvoiceResponse): NonNullable<ReportDetail['fee']> {
  return {
    total: invoice.amount,
    paymentTiming: invoice.paymentTiming,
    settlementSessionCount: invoice.settlementSessionCnt,
    editReason: invoice.adjustmentReason ?? undefined,
    previousUnpaidAmount: invoice.previousUnpaidAmount,
    setting: `${invoice.settlementSessionCnt}회차 · ${invoice.paymentTiming === 'PREPAID' ? '선불' : '후불'}${invoice.billedCycleStartDate ? ` · ${formatMonthDay(invoice.billedCycleStartDate)} 사이클` : ''}`,
    countedSessions: invoice.recognizedCount,
    calculatedAmount: invoice.calculatedAmount,
    calculationNote:
      invoice.recognizedCount !== null &&
      typeof invoice.calculatedAmount === 'number' &&
      invoice.recognizedCount * invoice.unitPrice !== invoice.calculatedAmount
        ? invoice.paymentTiming === 'PREPAID'
          ? '선불 교육비는 다음 사이클의 수업료 정책으로 계산돼요. 회당 단가는 원 미만을 버린 값이에요.'
          : '정산 회차를 채운 교육비는 설정 수업료로 청구돼요. 회당 단가는 원 미만을 버린 값이에요.'
        : undefined,
    unitPrice: invoice.unitPrice,
    cancellation: `${invoice.canceledCount ? `${invoice.canceledCount}회` : '없음'} · ${invoice.deductionAmount ? `${invoice.deductionAmount.toLocaleString('ko-KR')}원 차감` : '차감 없음'}`,
    account: `${invoice.bankName} ${invoice.accountNumber?.trim() || `****${invoice.accountLast4}`} ${invoice.accountHolder}`,
  };
}
export function reportComment(comment: ApiReportCommentResponse): ReportDetail['comment'] {
  const draft = comment.comment ?? '';
  return {
    draft,
    source: comment.commentSource ?? undefined,
    generationStatus: comment.aiStatus,
    memoCount: comment.memoCount,
    recordChanged: comment.recordChanged,
    softened: comment.softenedSentences ?? [],
    reviewed: comment.reviewed,
    drafting: comment.aiStatus === 'PENDING',
  };
}
export const loadReportComment = async (id: string, signal: AbortSignal) =>
  reportComment(await getReportComment(id, signal));
/** 정산 월은 서버의 YearMonth를 표시용으로만 바꿉니다. 현재 날짜로 계산하지 않습니다. */
export function settlementMonthLabel(value: string) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(value))
    throw new Error('리포트 정산 월 형식을 확인할 수 없어요.');
  return `${Number(value.slice(5))}월 정산`;
}
export async function loadReports(signal: AbortSignal): Promise<ReportData> {
  const result = await getReportDeliveries(signal);
  if (!Array.isArray(result.items)) throw new Error('리포트 목록 응답 형식을 확인할 수 없어요.');
  const reports: ReportItem[] = result.items.map((item) => {
    if (!item || !Number.isSafeInteger(item.reportId) || item.reportId <= 0)
      throw new Error('리포트 목록의 reportId를 확인할 수 없어요.');
    return {
      id: String(item.reportId),
      studentName: item.studentName,
      settlementMonth: settlementMonthLabel(item.settlementMonth),
      periodStart: item.period?.startDate,
      periodEnd: item.period?.endDate,
      status: reportStatus(item.status),
      parentReadAt: item.viewedAt ?? undefined,
    };
  });
  return { reports };
}
export async function loadReportDetail(id: string, signal: AbortSignal) {
  const [report, comment, me, deliveries] = await Promise.all([
    getReport(id, signal),
    getReportComment(id, signal),
    getMe(signal),
    getReportDeliveries(signal),
  ]);
  let invoice: ApiReportInvoiceResponse | null;
  try {
    invoice = await getReportInvoice(id, signal);
    if (!invoice || !Number.isSafeInteger(invoice.invoiceId) || invoice.invoiceId <= 0)
      throw new Error('교육비 안내를 확인하지 못했어요. 다시 불러와 주세요.');
  } catch (error) {
    if (error instanceof ApiError && error.status === 404 && error.code === 'INVOICE404_1')
      invoice = null;
    else throw error;
  }
  const understanding: Record<
    NonNullable<ApiReportResponse['understandingLevel']>,
    '상' | '중' | '하'
  > = { HIGH: '상', MEDIUM: '중', LOW: '하' };
  const delivery = deliveries.items.find((item) => String(item.reportId) === id);
  const data: ReportDetail = {
    id: String(report.reportId),
    studentName: report.studentName,
    teacherName: me.name ?? '',
    status: reportStatus(report.status),
    sentAt: delivery?.sentAt ?? undefined,
    parentReadAt: delivery?.viewedAt ?? undefined,
    sessionCount: report.stats.completedCount,
    periodStart: report.period.startDate,
    periodEnd: report.period.endDate,
    stats: {
      completedSessions: report.stats.completedCount,
      totalSessions: report.stats.targetCount,
      cancelledSessions: report.stats.canceledCount,
      homeworkRate: report.stats.homeworkRate,
      understanding: report.understandingLevel ? understanding[report.understandingLevel] : null,
    },
    progress: report.progress.map((item) => ({
      textbook: item.textbookName,
      startLesson: item.startLabel,
      currentLesson: item.endLabel,
    })),
    comment: reportComment(comment),
    fee: invoice ? invoiceFee(invoice) : null,
  };
  return {
    data,
    invoiceId: invoice ? String(invoice.invoiceId) : null,
    parents: report.parents ?? [],
  };
}
