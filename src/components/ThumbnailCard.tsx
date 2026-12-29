import { Image } from 'expo-image';
import { StyleSheet } from 'react-native';
import dayoff from '../../assets/images/thumbnail-cards/dayoff.png';
import homework from '../../assets/images/thumbnail-cards/homework.png';
import invitation from '../../assets/images/thumbnail-cards/invitation.png';
import report from '../../assets/images/thumbnail-cards/report.png';
import deposit from '../../assets/images/thumbnail-cards/deposit.png';

export const thumbnailCardTypes = [
  'dayoff',
  'homework',
  'invitation',
  'report',
  'deposit',
] as const;
export type ThumbnailCardType = (typeof thumbnailCardTypes)[number];

const sources = { dayoff, homework, invitation, report, deposit };

/** 카카오 공유용 가로형 썸네일. Figma에서 내보낸 PNG를 사용합니다. */
export function ThumbnailCard({ type }: { type: ThumbnailCardType }) {
  return (
    <Image
      source={sources[type]}
      style={styles.card}
      contentFit="contain"
      accessible={false}
      testID={`thumbnail-card-${type}`}
    />
  );
}

const styles = StyleSheet.create({
  card: { width: '100%', aspectRatio: 2 },
});
