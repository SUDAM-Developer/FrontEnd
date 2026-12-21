import { Image } from 'expo-image';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { semantic } from '@/styles/colors';
import { gap, padding, radius } from '@/styles/measurement';
import { lineHeight, typography } from '@/styles/typography';
import star from '../../assets/images/ai-star.svg';

/** Figma tag/AI. AI가 만든 초안임을 알립니다. */
export function AiDraftTag() {
  return (
    <View style={s.tag}>
      <View style={s.icon}>
        <Image source={star} style={s.star} accessible={false} />
      </View>
      <Text style={s.text}>AI 초안</Text>
    </View>
  );
}

// 색 토큰이 없는 그라데이션입니다. 지원하지 않는 환경에서는 시작 색으로 보입니다.
const gradient = 'linear-gradient(to bottom, #7072FF, #8CA6FF)';
const s = StyleSheet.create({
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: gap[2],
    paddingHorizontal: padding[8],
    paddingVertical: padding[4],
    borderRadius: radius.large,
    backgroundColor: '#7072FF',
    ...Platform.select({
      web: { backgroundImage: gradient },
      default: { experimental_backgroundImage: gradient },
    }),
  },
  icon: { width: 12, height: 12, alignItems: 'center', justifyContent: 'center' },
  star: { width: 10.36, height: 10.36 },
  text: {
    ...typography.caption[1].medium,
    lineHeight: lineHeight[12],
    color: semantic.text.default.inverse,
  },
});
