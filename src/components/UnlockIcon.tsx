import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import unlock from '../../assets/images/unlock.svg';

/** Figma ic16px_unlock. 20×20 틀 가운데에 그림을 둡니다. 좁은 곳에서는 style로 틀만 줄입니다. */
export function UnlockIcon({ style }: { style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[s.frame, style]}>
      <Image source={unlock} style={s.image} accessible={false} />
    </View>
  );
}

const s = StyleSheet.create({
  frame: { width: 20, height: 20, alignItems: 'center', justifyContent: 'center' },
  image: { width: 10.71, height: 14 },
});
