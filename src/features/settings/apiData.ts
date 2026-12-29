import { request } from '@/apis/client';
import { getPaymentHistory } from '@/apis/payments';
import type { ApiSettingsResponse } from '@/apis/models';
import type { SentRecord } from './sentRecords';
import type { IntroductionStatus, SettingsView, WithdrawalCheck } from './types';
import { parseWithdrawalCheck } from '@/features/settings/withdrawalCheck';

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

type CurriculumPassResponse = ApiSettingsResponse['curriculumPass'];

/** 지금 연장할 수 있는 이용권. 여러 장이면 만료가 가까운 것부터입니다. */
export function extendablePass(pass: CurriculumPassResponse) {
  return pass.items
    ?.filter((item) => item.status === 'AVAILABLE' && item.extendable && !item.extended)
    .sort((a, b) => a.expiresAt.localeCompare(b.expiresAt))[0];
}

function curriculumView(pass: CurriculumPassResponse): SettingsView['curriculum'] {
  const available = pass.items
    ?.filter((item) => item.status === 'AVAILABLE')
    .sort((a, b) => a.expiresAt.localeCompare(b.expiresAt))[0];
  const expiry = expiryLabel(available?.expiresAt ?? null);
  if (expiry) return { label: available?.extended ? `${expiry} · 연장함` : expiry, active: true };
  if (pass.availableCount > 0)
    return {
      label: expiryLabel(pass.nearestExpiresAt) ?? `${pass.availableCount}개`,
      active: true,
    };
  if (pass.hasPendingRequest) return { label: '승인 대기', active: false };
  const used = pass.items?.find((item) => item.status === 'USED');
  if (!used) {
    const expired = pass.items?.some((item) => item.status === 'EXPIRED');
    return { label: expired ? '만료' : '없음', active: false };
  }
  return {
    label: used.usedStudentName ? `사용함 · ${used.usedStudentName}` : '사용함',
    active: false,
  };
}

function subscriptionLabel(subscription: ApiSettingsResponse['subscription']) {
  if (subscription.hasPendingRequest) return '승인 대기';
  if (subscription.status === 'NONE') return '학생 1명 무료';
  const labels: Record<string, string> = { ACTIVE: '이용 중', GRACE: '갱신 필요', EXPIRED: '만료' };
  return labels[subscription.status] ?? '-';
}

export function toSettingsView(data: ApiSettingsResponse): SettingsView {
  return {
    name: data.profile.name,
    subjects: data.profile.subjects.map((subject) => subject.name),
    introduction: introductionStatus(data.intro),
    curriculum: curriculumView(data.curriculumPass),
    canExtendCurriculum: Boolean(extendablePass(data.curriculumPass)),
    subscriptionLabel: subscriptionLabel(data.subscription),
    pushEnabled: data.notification.pushEnabled,
  };
}

const paymentStatus = { PENDING: '승인 대기', APPROVED: '승인', REJECTED: '반려' };

/** 상품마다 가장 최근 요청의 '상품 상태'를 한 줄씩 보여 줍니다. 요청이 없으면 '없음'입니다. */
export async function loadDepositLabel(signal: AbortSignal): Promise<string> {
  const items = await getPaymentHistory(signal);
  const latest = new Map(
    [...items]
      .sort((a, b) => a.requestedAt.localeCompare(b.requestedAt))
      .map((item) => [item.product, item]),
  );
  if (!latest.size) return '없음';
  return [...latest.values()]
    .sort((a, b) => b.requestedAt.localeCompare(a.requestedAt))
    .map((item) => `${item.productName} ${paymentStatus[item.status]}`)
    .join('\n');
}

export async function loadWithdrawalCheck(signal: AbortSignal): Promise<WithdrawalCheck> {
  return parseWithdrawalCheck(
    await request<unknown>('/api/v1/users/me/withdrawal-check', { signal }),
  );
}

/** 전체 목록을 내려받지 않고 서버 페이지 집계로 보냄·확인함 건수를 더합니다. */
export async function loadSentCount(signal: AbortSignal): Promise<number> {
  const counts = await Promise.all(
    ['SENT', 'CONFIRMED'].map(async (tab) => {
      const result = await request<{ totalCount: number }>(
        `/api/v1/shares?tab=${tab}&page=0&size=1`,
        { signal },
      );
      if (!Number.isSafeInteger(result?.totalCount) || result.totalCount < 0)
        throw new Error('발송 기록 건수를 확인할 수 없어요.');
      return result.totalCount;
    }),
  );
  const total = counts.reduce((sum, count) => sum + count, 0);
  if (!Number.isSafeInteger(total)) throw new Error('발송 기록 건수를 확인할 수 없어요.');
  return total;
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
            item.shareId <= 0 ||
            !['PARENT', 'STUDENT'].includes(item.recipientRole) ||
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
