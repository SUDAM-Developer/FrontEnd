import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AppGraphic } from './AppGraphic';
import type { AppGraphicName } from './AppGraphic';
export type IntroductionStatus = 'not-started' | 'saved' | 'pending' | 'approved';
const content = {
  saved: {
    title: '소개서 진단 결과를 저장해 뒀어요',
    description: '8칸 중 5칸 완성 · 소개서 전문 받기 12,900원',
    art: 'finished' as AppGraphicName,
  },
  pending: {
    title: '입금 확인 중이에요',
    description: '승인 대기중이에요\n확인되면 알림과 함께 소개서 전문이 열려요',
    art: 'caution' as AppGraphicName,
  },
  approved: {
    title: '입금이 확인됐어요',
    description: '소개서 전문이 열렸어요 확인해보세요',
    art: 'payment' as AppGraphicName,
  },
};
export function IntroductionDiagnosisCard({
  status,
  description,
  onPress,
}: {
  status: Exclude<IntroductionStatus, 'not-started'>;
  description?: string;
  onPress: () => void;
}) {
  const item = content[status];
  return (
    <Pressable
      role="button"
      accessibilityLabel={item.title}
      onPress={onPress}
      style={({ pressed }) => [s.card, pressed && { opacity: 0.8 }]}
    >
      <View style={s.copy}>
        <Text style={[s.title, status === 'approved' && s.approved]}>{item.title}</Text>
        <Text style={s.description}>{description ?? item.description}</Text>
      </View>
      <AppGraphic name={item.art} size={64} style={s.art} />
    </Pressable>
  );
}
const s = StyleSheet.create({
  card: {
    minHeight: 88,
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: '#F7F8FB',
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  copy: { flex: 1 },
  title: { fontSize: 14, lineHeight: 20, color: '#383B46', fontWeight: '700' },
  approved: { color: '#05BEA7' },
  description: { fontSize: 12, lineHeight: 18, color: '#2D303D', marginTop: 4 },
  art: { width: 64, height: 60 },
});
