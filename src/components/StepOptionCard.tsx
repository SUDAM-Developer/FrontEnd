import { Pressable, StyleSheet, Text, View } from 'react-native';
import { semantic } from '@/styles/colors';
import { gap, lineWeight, padding, radius } from '@/styles/measurement';
import { typography } from '@/styles/typography';

/** 여러 단계 중 하나를 고르는 카드. 선택하면 파란 배경과 테두리로 바뀝니다. */
export function StepOptionCard({
  title,
  description,
  selected = false,
  onPress,
}: {
  title: string;
  description: string;
  selected?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      role="radio"
      aria-checked={selected}
      accessibilityLabel={`${title}. ${description}`}
      onPress={onPress}
      style={({ pressed }) => [s.card, selected && s.selected, pressed && s.pressed]}
    >
      <View style={s.copy}>
        <Text style={s.title}>{title}</Text>
        <Text style={s.description}>{description}</Text>
      </View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  card: {
    width: '100%',
    padding: padding[16],
    borderRadius: radius.small,
    backgroundColor: semantic.surface.subtle,
  },
  selected: {
    backgroundColor: semantic.surface.focused,
    borderWidth: lineWeight.regular,
    borderColor: semantic.border.focused,
  },
  pressed: { opacity: 0.8 },
  copy: { gap: gap[4] },
  title: { ...typography.body[3].bold, color: semantic.text.default.strong },
  description: { ...typography.caption[1].medium, color: semantic.text.default.neutral },
});
