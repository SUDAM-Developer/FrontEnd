import arrowBackImage from '../../assets/images/arrow_back.svg';
import { Pressable, StyleSheet } from 'react-native';
import { Image } from 'expo-image';

type Props = { onPress: () => void; disabled?: boolean };

/** 화면 왼쪽 위의 뒤로 가기 화살표입니다. 본문 여백이 24인 화면의 첫 줄에 둡니다. */
export function BackButton({ onPress, disabled }: Props) {
  return (
    <Pressable
      role="button"
      accessibilityLabel="뒤로 가기"
      disabled={disabled}
      onPress={onPress}
      style={s.back}
    >
      <Image source={arrowBackImage} style={s.icon} accessible={false} />
    </Pressable>
  );
}

// 누르는 영역(44)이 아이콘(24)보다 커서, 아이콘이 본문 왼쪽 선에 맞도록 당깁니다.
const s = StyleSheet.create({
  back: {
    width: 44,
    height: 44,
    marginLeft: -10,
    alignSelf: 'flex-start',
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: { width: 24, height: 24 },
});
