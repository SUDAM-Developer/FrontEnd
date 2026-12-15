import { Image } from 'expo-image';
import type { ImageProps } from 'expo-image';
import finished from '../../assets/images/graphics/finished.png';
import check from '../../assets/images/graphics/check.png';
import caution from '../../assets/images/graphics/caution.png';
import calendar from '../../assets/images/graphics/calendar.png';
import link from '../../assets/images/graphics/link.png';
import nothingFound from '../../assets/images/graphics/nothingFound.png';
import noLesson from '../../assets/images/graphics/noLesson.png';
import payment from '../../assets/images/graphics/payment.png';
import variant2 from '../../assets/images/graphics/variant2.png';
import waiting from '../../assets/images/graphics/waiting.png';
export const appGraphicNames = [
  'finished',
  'check',
  'caution',
  'calendar',
  'link',
  'nothingFound',
  'noLesson',
  'payment',
  'variant2',
  'waiting',
] as const;
export type AppGraphicName = (typeof appGraphicNames)[number];
const sources = {
  finished,
  check,
  caution,
  calendar,
  link,
  nothingFound,
  noLesson,
  payment,
  variant2,
  waiting,
};
/** SVG 원본과 함께 제공하는 공통 그래픽. 플랫폼별 SVG 필터 차이를 피하는 PNG 표시본입니다. */
export function AppGraphic({
  name,
  size = 100,
  style,
  label,
}: {
  name: AppGraphicName;
  size?: number;
  style?: ImageProps['style'];
  label?: string;
}) {
  return (
    <Image
      source={sources[name]}
      style={[{ width: size, height: size }, style]}
      contentFit="contain"
      accessible={Boolean(label)}
      accessibilityLabel={label}
    />
  );
}
