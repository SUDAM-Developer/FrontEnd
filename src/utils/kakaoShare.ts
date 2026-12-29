import type { ShareKind } from '@/apis/shares';
import type { ReportShareSummary, PaymentShareSummary } from '@/features/sharing/message';
import type { ApiShareResponse } from '@/apis/models';
/** 네이티브 공유 방식은 아직 준비되지 않았습니다. */
export function isKakaoShareReady() {
  return false;
}
/** 네이티브 공유 방식은 별도 설정이 필요합니다. */
export async function prepareKakaoShare(): Promise<void> {
  throw new Error('카카오톡 공유는 웹에서 이용해 주세요.');
}
export function openKakaoShare(
  share: ApiShareResponse,
  kind: ShareKind = 'SETTLEMENT_REPORT',
  reportSummary?: ReportShareSummary,
  paymentSummary?: PaymentShareSummary,
): void {
  void share;
  void kind;
  void reportSummary;
  void paymentSummary;
  throw new Error('카카오톡 공유는 웹에서 이용해 주세요.');
}
