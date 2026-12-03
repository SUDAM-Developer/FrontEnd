import { Image } from 'expo-image';
import dayoff from '../../assets/images/thumbnails/dayoff.png';
import homework from '../../assets/images/thumbnails/homework.png';
import invite from '../../assets/images/thumbnails/invite.png';
import report from '../../assets/images/thumbnails/report.png';
export const notificationThumbnailTypes = ['dayoff', 'homework', 'invite', 'report'] as const;
export type NotificationThumbnailType = (typeof notificationThumbnailTypes)[number];
const sources = { dayoff, homework, invite, report };
/** 전달받은 SVG를 함께 보관하고, 필터 호환성을 위해 화면에는 PNG를 사용합니다. */
export function NotificationThumbnail({
  type,
  size = 56,
}: {
  type: NotificationThumbnailType;
  size?: number;
}) {
  return (
    <Image
      source={sources[type]}
      style={{ width: size, height: size }}
      contentFit="contain"
      accessible={false}
    />
  );
}
