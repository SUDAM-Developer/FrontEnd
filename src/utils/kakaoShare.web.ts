import { shareMessage } from '@/features/sharing/message';
import type { ReportShareSummary, PaymentShareSummary } from '@/features/sharing/message';
import type { ShareKind } from '@/apis/shares';
import type { ApiShareResponse } from '@/apis/models';
type KakaoSdk = {
  init: (key: string) => void;
  isInitialized: () => boolean;
  Share: { sendDefault: (settings: unknown) => void };
};
declare global {
  interface Window {
    Kakao?: KakaoSdk;
  }
}
let loading: Promise<void> | null = null;
/** 공유용 공개 JavaScript 키 설정 여부입니다. 링크 준비 여부는 메시지 종류별로 검사합니다. */
export function isKakaoShareReady() {
  return Boolean(process.env.EXPO_PUBLIC_KAKAO_JAVASCRIPT_KEY?.trim());
}
export function prepareKakaoShare(): Promise<void> {
  const key = process.env.EXPO_PUBLIC_KAKAO_JAVASCRIPT_KEY?.trim();
  if (!key)
    return Promise.reject(
      new Error('카카오톡 공유 설정을 준비 중이에요. 아직 발송 처리하지 않았습니다.'),
    );
  loading ??= new Promise<void>((resolve, reject) => {
    let settled = false;
    const script = document.createElement('script');
    const finish = (error?: unknown) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      if (script) {
        script.onload = null;
        script.onerror = null;
      }
      if (error) {
        script?.remove();
        reject(error);
      } else resolve();
    };
    const timeout = setTimeout(
      () => finish(new Error('카카오톡 공유 연결이 지연되고 있어요. 다시 시도해 주세요.')),
      12000,
    );
    const initialize = () => {
      if (settled) return;
      try {
        if (!window.Kakao) throw new Error('카카오톡 공유를 불러오지 못했어요.');
        if (!window.Kakao.isInitialized()) window.Kakao.init(key);
        finish();
      } catch (error) {
        finish(error);
      }
    };
    if (window.Kakao) {
      initialize();
      return;
    }
    script.src = 'https://t1.kakaocdn.net/kakao_js_sdk/2.8.5/kakao.min.js';
    script.integrity = 'sha384-v6JKY3z4FUkWq21oZDHZe74YvuPk/WUrVLrDHTBojHXClOSa3iXy7sCXPY1jkFbj';
    script.crossOrigin = 'anonymous';
    script.onload = initialize;
    script.onerror = () =>
      finish(new Error('카카오톡 공유를 불러오지 못했어요. 다시 시도해 주세요.'));
    document.head.appendChild(script);
  }).catch((error) => {
    loading = null;
    throw error;
  });
  return loading;
}
/** 공유 창 호출 성공은 사용자의 실제 메시지 전송 완료를 보증하지 않습니다. */
export function openKakaoShare(
  share: ApiShareResponse,
  kind: ShareKind = 'SETTLEMENT_REPORT',
  reportSummary?: ReportShareSummary,
  paymentSummary?: PaymentShareSummary,
) {
  if (!window.Kakao?.isInitialized()) throw new Error('카카오톡 공유를 준비하지 못했어요.');
  const origin = process.env.EXPO_PUBLIC_SHARE_ORIGIN || 'https://sudam.app';
  window.Kakao.Share.sendDefault(shareMessage(share, kind, origin, reportSummary, paymentSummary));
}
