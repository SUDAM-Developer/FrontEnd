import { getInvoices } from '@/apis/billing';
import type { ApiReportDeliveryItem, ApiSettingsResponse } from '@/apis/models';
import { getReportDeliveries } from '@/apis/reports';
import { reportStatus } from '@/features/report/apiData';
import type { SentRecord } from './sentRecords';
import type { IntroductionStatus, PendingPayment, SettingsView } from './types';

/** 서버 LocalDateTime(2026-10-10T00:00:00)의 날짜를 시간대 변환 없이 표시합니다. */
function expiryLabel(value: string | null) {
  const match = value?.match(/^\d{4}-(\d{2})-(\d{2})/);
  return match ? `~ ${Number(match[1])}월 ${Number(match[2])}일` : null;
}

function introductionStatus({ status, unlockedAt }: ApiSettingsResponse['intro']) {
  const result: IntroductionStatus =
    unlockedAt || status === 'UNLOCKED'
      ? 'open'
      : status === 'DIAGNOSED'
        ? 'diagnosed'
        : status === 'PENDING'
          ? 'pending'
          : status === 'NONE'
            ? 'none'
            : 'unknown';
  return result;
}

function curriculumView(pass: ApiSettingsResponse['curriculumPass']): SettingsView['curriculum'] {
  const expiry = pass.availableCount > 0 ? expiryLabel(pass.nearestExpiresAt) : null;
  if (expiry) return { label: expiry, active: true };
  if (pass.availableCount > 0) return { label: `${pass.availableCount}개`, active: true };
  return { label: pass.hasPendingRequest ? '승인 대기' : '없음', active: false };
}

function subscriptionLabel(subscription: ApiSettingsResponse['subscription']) {
  if (subscription.hasPendingRequest) return '승인 대기';
  if (subscription.status === 'NONE') return '학생 1명 무료';
  return subscription.nextBillingOn ? '이용 중' : '-';
}

export function toSettingsView(data: ApiSettingsResponse): SettingsView {
  return {
    name: data.profile.name,
    subjects: data.profile.subjects.map((subject) => subject.name),
    introduction: introductionStatus(data.intro),
    curriculum: curriculumView(data.curriculumPass),
    canExtendCurriculum:
      data.curriculumPass.items?.some(
        (item) => item.status === 'AVAILABLE' && item.extendable && !item.extended,
      ) ?? false,
    // 이용권 연장은 후속 범위이며 입금 내역은 별도 API 화면에서 조회합니다.
    subscriptionLabel: subscriptionLabel(data.subscription),
    pushEnabled: data.notification.pushEnabled,
  };
}

/** 학부모가 입금했다고 알렸지만 아직 확인하지 않은 교육비 */
export async function loadPendingPayments(signal: AbortSignal): Promise<PendingPayment[]> {
  const { items } = await getInvoices(signal);
  return items
    .filter((item) => item.status === 'CONFIRM_REQUESTED')
    .map((item) => ({ studentName: item.studentName, amount: item.balance }));
}

function toSentRecord(item: ApiReportDeliveryItem): SentRecord {
  const record = {
    id: String(item.reportId),
    title: '정산 리포트 · 교육비 안내',
    recipient: `${item.studentName} 학부모님`,
  };
  const status = reportStatus(item.status);
  // 예약 시각은 응답에 없어 표시하지 않습니다.
  if (status === 'scheduled') return { ...record, status: 'scheduled' };
  if (status !== 'sent') return { ...record, status: 'unsent', at: item.createdAt };
  // 서버는 리포트를 카카오톡 공유로만 보냄 처리합니다.
  return {
    ...record,
    channel: 'kakao',
    status: item.viewedAt ? 'viewed' : 'sent',
    at: item.viewedAt ?? item.sentAt ?? undefined,
  };
}

/** 공유 기록 전체를 조회하는 API가 없어 정산 리포트의 발송 현황만 불러옵니다. */
export async function loadSentRecords(signal: AbortSignal): Promise<SentRecord[]> {
  const { items } = await getReportDeliveries(signal);
  return items.map(toSentRecord);
}
