import { Children } from 'react';
import type { ReactNode } from 'react';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { semantic } from '@/styles/colors';
import { gap, lineWeight, padding, radius } from '@/styles/measurement';
import { typography } from '@/styles/typography';
import arrowRightImage from '../../../assets/images/arrow_right_16.svg';

export function SettingsSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={s.section}>
      <Text role="heading" style={s.sectionTitle}>
        {title}
      </Text>
      <View style={s.card}>
        {Children.toArray(children).map((child, index) => (
          <View key={index}>
            {index > 0 && <View style={s.divider} />}
            {child}
          </View>
        ))}
      </View>
    </View>
  );
}

const valueColors = {
  neutral: semantic.text.default.neutral,
  weak: semantic.text.default.weak,
  brand: semantic.text.brand.assistive,
  warning: semantic.text.feedback.warning,
};

// 시안의 상태 태그 네 가지(열림 · 승인 대기 · 진단 결과 · 없음)입니다.
const tagColors = {
  success: { background: semantic.surface.success, text: semantic.text.feedback.success },
  warning: { background: semantic.surface.warning, text: semantic.text.feedback.warning },
  neutral: { background: semantic.surface.disabled, text: semantic.text.default.weak },
};

export type TagTone = keyof typeof tagColors;

type SettingsRowProps = {
  label: string;
  value?: string;
  valueTone?: keyof typeof valueColors;
  /** 값을 상태 태그로 표시합니다. */
  tag?: TagTone;
  /** 로그아웃처럼 화살표 없이 누르는 줄은 false */
  arrow?: boolean;
  onPress?: () => void;
};

export function SettingsRow({
  label,
  value,
  valueTone = 'weak',
  tag,
  arrow = true,
  onPress,
}: SettingsRowProps) {
  const content = (
    <>
      <Text style={s.label}>{label}</Text>
      {(value !== undefined || (onPress && arrow)) && (
        <View style={s.trailing}>
          {value === undefined ? null : tag ? (
            <View style={[s.tag, { backgroundColor: tagColors[tag].background }]}>
              <Text style={[s.tagText, { color: tagColors[tag].text }]}>{value}</Text>
            </View>
          ) : (
            <Text style={[s.value, { color: valueColors[valueTone] }]}>{value}</Text>
          )}
          {onPress && arrow && (
            <Image source={arrowRightImage} style={s.arrow} accessible={false} />
          )}
        </View>
      )}
    </>
  );
  if (!onPress) return <View style={s.row}>{content}</View>;
  return (
    <Pressable
      role="button"
      accessibilityLabel={value ? `${label}, ${value}` : label}
      onPress={onPress}
      style={({ pressed }) => [s.row, pressed && s.pressed]}
    >
      {content}
    </Pressable>
  );
}

const s = StyleSheet.create({
  section: { gap: gap[8] },
  sectionTitle: {
    ...typography.body[4].semiBold,
    color: semantic.text.default.neutral,
    paddingHorizontal: padding[8],
  },
  card: {
    backgroundColor: semantic.surface.subtle,
    borderRadius: radius.medium,
    paddingHorizontal: padding[16],
  },
  divider: { height: lineWeight.subtle, backgroundColor: semantic.border.default },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: gap[12],
    paddingVertical: padding[20],
  },
  pressed: { opacity: 0.6 },
  label: {
    ...typography.body[4].semiBold,
    color: semantic.text.default.neutral,
    flexShrink: 0,
  },
  trailing: { flexDirection: 'row', alignItems: 'center', gap: gap[4], flexShrink: 1 },
  value: { ...typography.body[4].medium, textAlign: 'right', flexShrink: 1 },
  arrow: { width: 16, height: 16 },
  tag: {
    width: 58,
    alignItems: 'center',
    padding: padding[4],
    borderRadius: radius.small,
  },
  tagText: typography.body[5].medium,
});
