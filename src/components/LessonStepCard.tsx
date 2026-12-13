import { Pressable, StyleSheet, Text, View } from 'react-native';
export type LessonStepState = 'default' | 'active' | 'completed';
export function LessonStepCard({
  number,
  title,
  description,
  state = 'default',
  onPress,
}: {
  number: number;
  title: string;
  description: string;
  state?: LessonStepState;
  onPress: () => void;
}) {
  const done = state === 'completed';
  return (
    <Pressable
      role="button"
      accessibilityLabel={`${number}. ${title}${done ? ', 완료' : state === 'active' ? ', 진행 중' : ''}`}
      onPress={onPress}
      style={({ pressed }) => [
        s.card,
        state === 'active' && s.active,
        done && s.completed,
        pressed && { opacity: 0.8 },
      ]}
    >
      <View style={[s.number, state !== 'default' && s.blueCircle]}>
        <Text style={[s.numberText, state !== 'default' && s.blue]}>{done ? '✓' : number}</Text>
      </View>
      <View style={s.copy}>
        <Text style={[s.title, done && s.muted]}>{title}</Text>
        <Text style={[s.description, done && s.muted]}>{description}</Text>
      </View>
      <Text accessible={false} style={[s.chevron, done && s.muted]}>
        ›
      </Text>
    </Pressable>
  );
}
const s = StyleSheet.create({
  card: {
    minHeight: 73,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    backgroundColor: '#FBFBFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E8EBF3',
    borderRadius: 4,
  },
  active: { backgroundColor: '#EBF6FF' },
  completed: { backgroundColor: '#FFFFFF' },
  number: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#E8EBF3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  blueCircle: { backgroundColor: '#D6EDFF' },
  numberText: { fontSize: 12, color: '#848A91' },
  blue: { color: '#219BFF' },
  copy: { flex: 1 },
  title: { fontSize: 14, lineHeight: 20, fontWeight: '700', color: '#0F1117' },
  description: { fontSize: 12, lineHeight: 18, marginTop: 4, color: '#383B46' },
  muted: { color: '#848A91' },
  chevron: { color: '#454954', fontSize: 26 },
});
