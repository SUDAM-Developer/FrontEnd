import { Image } from 'expo-image';
import calendar from '../../assets/images/icons/calendar.svg';
export function CalendarIcon({ size = 12 }: { size?: number }) {
  return (
    <Image
      source={calendar}
      style={{ width: size, height: size }}
      contentFit="contain"
      accessible={false}
    />
  );
}
