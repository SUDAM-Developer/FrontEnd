import type { BannerNotification } from './PushBannerProvider';
/** 실제 승인 이벤트를 확인한 호출부에서 사용합니다. 자체적으로 승인이나 구독을 생성하지 않습니다. */
export function depositApprovedNotification(onPress: () => void): BannerNotification {
  return { title: '입금이 확인됐어요', message: '소개서 전문을 확인해보세요', onPress };
}
export function subscriptionStartedNotification(
  tutoringName: string,
  onPress: () => void,
): BannerNotification {
  return {
    title: '구독이 시작됐어요',
    message: `${tutoringName} 과외를 먼저 만들 수 있어요`,
    onPress,
  };
}
