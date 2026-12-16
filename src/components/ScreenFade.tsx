import { type ReactNode, useEffect, useState } from 'react';
import { Animated, Platform, StyleSheet } from 'react-native';

type Props = {
  navigation: { addListener: (type: 'focus' | 'blur', listener: () => void) => () => void };
  children: ReactNode;
};

/** 웹의 Stack에는 전환 효과가 없어, 화면이 보일 때마다 서서히 나타나게 합니다. */
export function ScreenFade({ navigation, children }: Props) {
  const [opacity] = useState(() => new Animated.Value(Platform.OS === 'web' ? 0 : 1));
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const show = () =>
      Animated.timing(opacity, { toValue: 1, duration: 200, useNativeDriver: false }).start();
    show();
    const removeFocus = navigation.addListener('focus', show);
    // 뒤로 돌아올 때도 나타나는 효과가 보이도록, 가려질 때 미리 투명하게 둡니다.
    const removeBlur = navigation.addListener('blur', () => opacity.setValue(0));
    return () => {
      removeFocus();
      removeBlur();
      opacity.stopAnimation();
    };
  }, [navigation, opacity]);
  return <Animated.View style={[s.fill, { opacity }]}>{children}</Animated.View>;
}
const s = StyleSheet.create({ fill: { flex: 1 } });
