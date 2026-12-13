import type { ReactNode } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
/** 잠금은 표시 처리입니다. 실제 유료 전문은 승인 전 서버에서 내려주지 않아야 합니다. */
export function LockedContent({
  children,
  label = '결제하면 열려요',
}: {
  children: ReactNode;
  label?: string;
}) {
  return (
    <View style={s.root}>
      <View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[s.content, Platform.OS === 'web' && { filter: 'blur(4px)' }]}
      >
        {children}
      </View>
      <View style={s.cover}>
        <Text style={s.label}>{label}</Text>
      </View>
    </View>
  );
}
const s = StyleSheet.create({
  root: {
    minHeight: 142,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E8EBF3',
    borderRadius: 4,
    backgroundColor: '#FBFBFF',
  },
  content: { padding: 20, opacity: 0.18 },
  cover: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { color: '#383B46', fontSize: 14, fontWeight: '600' },
});
