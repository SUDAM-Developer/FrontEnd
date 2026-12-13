import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { primitive, semantic } from '@/styles/colors';
import { padding, radius } from '@/styles/measurement';
import { typography } from '@/styles/typography';

type ToastProps = {
  message: string;
  /** 표시 시간이 지나면 호출합니다. 매 렌더마다 바뀌지 않는 함수를 전달하세요. */
  onHide: () => void;
  durationMs?: number;
  /** light: 연한 배경·파란 글씨, dark: 어두운 배경·흰 글씨 */
  tone?: 'light' | 'dark';
  /** 위치를 바꿀 때만 전달합니다. */
  style?: StyleProp<ViewStyle>;
};

/** 화면 아래쪽에 잠깐 표시하는 완료 안내입니다. SafeAreaView 안에 배치합니다. */
export function Toast({ message, onHide, durationMs = 3000, tone = 'light', style }: ToastProps) {
  const insets = useSafeAreaInsets();
  useEffect(() => {
    const timer = setTimeout(onHide, durationMs);
    return () => clearTimeout(timer);
  }, [message, onHide, durationMs]);
  return (
    // 시안은 화면 맨 아래에서 45 떨어져 있습니다.
    <View style={[s.slot, { bottom: Math.max(45 - insets.bottom, padding[12]) }, style]}>
      <View
        role="status"
        accessibilityLiveRegion="polite"
        style={[s.toast, tone === 'dark' && s.darkToast]}
      >
        <Text style={[s.text, tone === 'dark' && s.darkText]}>{message}</Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  slot: {
    position: 'absolute',
    left: padding[12],
    right: padding[12],
    alignItems: 'center',
    pointerEvents: 'none',
  },
  toast: {
    padding: padding[8],
    borderRadius: radius.full,
    backgroundColor: semantic.surface.default,
    boxShadow: `1px 1px 6.8px ${primitive.blue[100]}`,
  },
  darkToast: {
    backgroundColor: semantic.surface.inverse,
    boxShadow: `0px 1px 3px ${primitive.gray[300]}`,
  },
  text: {
    ...typography.caption[1].medium,
    lineHeight: 16,
    color: semantic.text.brand.assistive,
    textAlign: 'center',
  },
  darkText: { color: semantic.text.default.inverse },
});
