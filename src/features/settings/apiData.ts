import { request } from '@/apis/client';
import { getInvoices } from '@/apis/billing';
import type { ApiSettingsResponse } from '@/apis/models';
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

/** 서버 발송 기록의 실제 탭·페이지를 끝까지 조회합니다. 예약 발송은 제공되지 않습니다. */
export async function loadSentRecords(signal: AbortSignal): Promise<SentRecord[]> {
  const tabs = [
    ['SENT', 'sent'],
    ['CONFIRMED', 'viewed'],
    ['NOT_SENT', 'unsent'],
  ] as const;
  const labels: Record<string, string> = {
    INVITE: '과외 초대',
    INVITE_RESEND: '과외 초대 다시 보내기',
    LESSON_PLAN: '수업 계획서',
    FIRST_INVOICE: '첫 교육비 안내',
    LESSON_UPDATE: '학생 오늘 근황',
    HOMEWORK: '다음 숙제',
    MAKEUP: '보강 날짜',
    TIME_CHANGE: '수업 시간 변경',
    EVENT_SHARE: '일정 안내',
    SETTLEMENT_REPORT: '정산 리포트',
    PAYMENT_RESEND: '교육비 안내 다시 보내기',
    INVITE_ACCEPTED: '초대 수락',
  };
  const groups = await Promise.all(
    tabs.map(async ([tab, status]) => {
      const result: SentRecord[] = [];
      for (let page = 0; page < 1000; page++) {
        const v = await request<{
          items: {
            shareId: number;
            kind: string;
            studentName: string;
            recipientRole: string;
            recipientLabel: string | null;
            channel: string;
            sharedAt: string | null;
          }[];
          hasNext: boolean;
          page: number;
        }>(`/api/v1/shares?tab=${tab}&page=${page}&size=50`, { signal });
        if (!v || !Array.isArray(v.items) || typeof v.hasNext !== 'boolean' || v.page !== page)
          throw new Error('발송 기록을 확인할 수 없어요.');
        for (const item of v.items) {
          if (
            !Number.isSafeInteger(item.shareId) ||
            typeof item.studentName !== 'string' ||
            !labels[item.kind] ||
            !['KAKAO_SHARE', 'LINK_PAGE', 'APP'].includes(item.channel)
          )
            throw new Error('발송 기록 항목을 확인할 수 없어요.');
          result.push({
            id: `${tab}:${item.shareId}`,
            title: labels[item.kind],
            recipient: `${item.studentName} ${item.recipientRole === 'STUDENT' ? '학생' : ({ MOTHER: '어머님', FATHER: '아버님', GUARDIAN: '보호자님' }[item.recipientLabel ?? ''] ?? '학부모님')}`,
            channel:
              item.channel === 'KAKAO_SHARE'
                ? 'kakao'
                : item.channel === 'LINK_PAGE'
                  ? 'link'
                  : 'app',
            status,
            at: item.sharedAt ?? undefined,
          });
        }
        if (!v.hasNext) return result;
      }
      throw new Error('발송 기록이 많아 한 번에 불러오지 못했어요.');
    }),
  );
  return groups.flat();
}
