import { useCallback, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import {
  Animated,
  Easing,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

const SLIDE_MS = 300;

function slide(progress: Animated.Value, toValue: 0 | 1) {
  return Animated.timing(progress, {
    toValue,
    duration: SLIDE_MS,
    easing: toValue === 1 ? Easing.out(Easing.cubic) : Easing.in(Easing.cubic),
    useNativeDriver: Platform.OS !== 'web',
  });
}

/**
 * 바텀시트를 여닫는 움직임입니다. 시트를 그리는 컴포넌트는 열 때 마운트하고,
 * 닫을 때는 close(다음 동작)로 시트가 내려간 뒤에 언마운트합니다.
 */
export function useBottomSheet() {
  const [progress] = useState(() => new Animated.Value(0));
  const [closing, setClosing] = useState(false);
  const locked = useRef(false);

  useEffect(() => {
    const animation = slide(progress, 1);
    animation.start();
    return () => animation.stop();
  }, [progress]);

  const close = useCallback(
    (onClosed: () => void) => {
      if (locked.current) return;
      locked.current = true;
      setClosing(true);
      slide(progress, 0).start(({ finished }) => {
        if (finished) onClosed();
      });
    },
    [progress],
  );

  return { progress, closing, close };
}

type Props = {
  sheet: ReturnType<typeof useBottomSheet>;
  accessibilityLabel: string;
  /** 시트 바깥(어두운 배경)을 누르는 버튼의 이름 */
  dismissLabel: string;
  dismissDisabled?: boolean;
  /** 바깥을 누르거나 뒤로 가기를 했을 때. 닫으려면 sheet.close를 부릅니다. */
  onDismiss: () => void;
  backdropColor?: string;
  busy?: boolean;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
};

/** 어두운 배경은 제자리에서 나타나고 시트만 아래에서 올라옵니다. (Modal의 slide는 배경까지 함께 움직입니다.) */
export function BottomSheet({
  sheet: { progress, closing },
  accessibilityLabel,
  dismissLabel,
  dismissDisabled = false,
  onDismiss,
  backdropColor = '#2D303D80',
  busy,
  style,
  children,
}: Props) {
  const { height } = useWindowDimensions();
  const translateY = progress.interpolate({ inputRange: [0, 1], outputRange: [height, 0] });

  return (
    <Modal
      transparent
      visible
      animationType="none"
      onRequestClose={() => {
        if (!dismissDisabled) onDismiss();
      }}
    >
      {/* 내려가는 동안 버튼이 다시 눌리지 않게 막습니다. */}
      <View style={[s.container, closing && s.closing]}>
        <Animated.View
          style={[StyleSheet.absoluteFill, { backgroundColor: backdropColor, opacity: progress }]}
        />
        <Pressable
          role="button"
          accessibilityLabel={dismissLabel}
          disabled={dismissDisabled}
          onPress={onDismiss}
          style={StyleSheet.absoluteFill}
        />
        <Animated.View
          role="dialog"
          accessibilityViewIsModal
          accessibilityLabel={accessibilityLabel}
          aria-busy={busy}
          style={[style, { transform: [{ translateY }] }]}
        >
          {children}
        </Animated.View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', overflow: 'hidden' },
  closing: { pointerEvents: 'none' },
});
