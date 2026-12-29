import type { ApiShareResponse } from '@/apis/models';
import type { ShareKind } from '@/apis/shares';
const images: Record<ShareKind, string> = {
  TIME_CHANGE: 'dayoff',
  LESSON_PLAN: 'invitation',
  INVITE: 'invitation',
  INVITE_RESEND: 'invitation',
  LESSON_UPDATE: 'lesson-update',
  HOMEWORK: 'homework',
  MAKEUP: 'dayoff',
  SETTLEMENT_REPORT: 'report',
  PAYMENT_RESEND: 'deposit',
  FIRST_INVOICE: 'deposit',
};
/** 이미 인증된 리포트 상세·청구 API에서 가져온 값만 전달합니다. */
export type ReportShareSummary = {
  studentName: string;
  completedSessions: number;
  totalSessions: number;
  homeworkRate: number | null;
  fee: {
    total: number;
    paymentTiming?: 'PREPAID' | 'POSTPAID';
    settlementSessionCount?: number;
  } | null;
};

export type PaymentShareSummary = {
  studentName: string;
  billedAmount: number;
  remainingAmount: number;
};

export function paymentCardDetails(summary: PaymentShareSummary) {
  return {
    header: '교육비 안내',
    title: `${summary.studentName} 학생 교육비 안내`,
    description: `교육비 ${summary.billedAmount.toLocaleString('ko-KR')}원`,
    items: [{ item: '미입금', itemOp: `${summary.remainingAmount.toLocaleString('ko-KR')}원` }],
  };
}

export function reportCardDetails(summary: ReportShareSummary) {
  const { studentName, completedSessions, totalSessions, homeworkRate, fee } = summary;
  const items = [
    { item: '수업', itemOp: `${completedSessions}/${totalSessions}회` },
    { item: '숙제 수행률', itemOp: homeworkRate === null ? '미평가' : `${homeworkRate}%` },
  ];
  if (fee) {
    const label =
      fee.paymentTiming === 'PREPAID' && fee.settlementSessionCount
        ? `다음 ${fee.settlementSessionCount}회차 교육비`
        : '교육비';
    items.push({ item: label, itemOp: `${fee.total.toLocaleString('ko-KR')}원` });
  }
  return {
    header: `${totalSessions}회차 정산 리포트`,
    body: fee
      ? `${studentName} 학생의 정산 리포트와\n교육비 안내예요.`
      : `${studentName} 학생의 정산 리포트예요.`,
    items,
  };
}

/** 주소는 서버 응답만 사용하며 문서 화면이 없는 유형의 버튼을 임의로 만들지 않습니다. */
export function shareMessage(
  share: ApiShareResponse,
  kind: ShareKind,
  origin: string,
  reportSummary?: ReportShareSummary,
  paymentSummary?: PaymentShareSummary,
) {
  if (!share || !Number.isSafeInteger(share.shareId) || share.shareId <= 0)
    throw new Error('공유 정보를 확인할 수 없어요.');
  let base: URL, url: URL;
  try {
    base = new URL(origin);
    url = new URL(share.url);
  } catch {
    throw new Error('공유 링크를 확인할 수 없어요.');
  }
  if (
    base.protocol !== 'https:' ||
    url.protocol !== 'https:' ||
    url.origin !== base.origin ||
    url.username ||
    url.password ||
    !share.title?.trim() ||
    !share.description?.trim()
  )
    throw new Error('공유할 메시지와 링크를 확인할 수 없어요.');
  const route = url.pathname;
  const root = /^\/l\/[^/]+\/?$/;
  const studentRoot = /^\/s\/[^/]+\/?$/;
  const supported =
    kind === 'LESSON_UPDATE'
      ? /^\/l\/[^/]+\/sessions\/[1-9]\d*\/lesson-update$/.test(route)
      : kind === 'HOMEWORK'
        ? /^\/[ls]\/[^/]+\/sessions\/[1-9]\d*\/homework$/.test(route)
        : kind === 'MAKEUP'
          ? /^\/l\/[^/]+\/makeup-requests\/[1-9]\d*$/.test(route)
          : ['FIRST_INVOICE', 'PAYMENT_RESEND'].includes(kind)
            ? /^\/l\/[^/]+\/invoices\/[1-9]\d*$/.test(route)
            : kind === 'SETTLEMENT_REPORT'
              ? /^\/l\/[^/]+\/reports\/[1-9]\d*$/.test(route)
              : ['TIME_CHANGE', 'INVITE', 'INVITE_RESEND', 'LESSON_PLAN'].includes(kind) &&
                (root.test(route) ||
                  (['INVITE', 'INVITE_RESEND'].includes(kind) && studentRoot.test(route)));
  if (!supported)
    throw new Error('받는 분이 열어볼 화면을 준비 중이에요. 아직 발송하지 않았습니다.');
  const link = { mobileWebUrl: share.url, webUrl: share.url };
  const square = kind === 'LESSON_UPDATE';
  const report =
    kind === 'SETTLEMENT_REPORT' && reportSummary ? reportCardDetails(reportSummary) : null;
  const payment =
    kind === 'PAYMENT_RESEND' && paymentSummary ? paymentCardDetails(paymentSummary) : null;
  return {
    objectType: 'feed',
    content: {
      title: (report?.body ?? payment?.title ?? share.title).slice(0, 200),
      ...(report ? {} : { description: (payment?.description ?? share.description).slice(0, 400) }),
      imageUrl: new URL(`/share-thumbnails/${images[kind]}.png`, base).href,
      imageWidth: square ? 320 : 800,
      imageHeight: square ? 320 : 400,
      link,
    },
    ...(report
      ? {
          itemContent: {
            profileText: report.header,
            // 피드 B형은 요약 정보가 있어야 항목 값을 우측 정렬합니다.
            items: reportSummary?.fee ? report.items.slice(0, 2) : report.items,
            ...(reportSummary?.fee
              ? { sum: report.items[2].item, sumOp: report.items[2].itemOp }
              : {}),
          },
        }
      : payment
        ? { itemContent: { profileText: payment.header, items: payment.items } }
        : {}),
    // 수업 시간 변경은 서버가 버튼 문구를 내려줘도 버튼 없이 보냅니다.
    buttons:
      kind !== 'TIME_CHANGE' && share.buttonTitle
        ? [{ title: share.buttonTitle.slice(0, 8), link }]
        : [],
    serverCallbackArgs: { shareId: String(share.shareId) },
  };
}
