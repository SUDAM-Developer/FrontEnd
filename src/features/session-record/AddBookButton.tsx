import { Pressable, StyleSheet, Text } from 'react-native';
import { Image } from 'expo-image';
import addImage from '../../../assets/images/add.svg';
import { semantic } from '@/styles/colors';
import { gap, lineWeight, padding, radius } from '@/styles/measurement';
import { typography } from '@/styles/typography';

type Props = { disabled?: boolean; onPress: () => void };

/** 교재 목록 아래의 '교재 추가' 버튼 (T-10) */
export function AddBookButton({ disabled, onPress }: Props) {
  return (
    <Pressable
      role="button"
      accessibilityLabel="교재 추가"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [s.button, pressed && s.pressed]}
    >
      <Image source={addImage} style={s.icon} />
      <Text style={s.label}>교재 추가</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  button: {
    height: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: gap[8],
    paddingHorizontal: padding[12],
    borderRadius: radius.medium,
    borderWidth: lineWeight.regular,
    borderColor: semantic.border.default,
    backgroundColor: semantic.surface.default,
  },
  pressed: { backgroundColor: semantic.surface.disabled },
  icon: { width: 16, height: 16 },
  label: { ...typography.body[3].medium, color: semantic.text.default.weak },
});
