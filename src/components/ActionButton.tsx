import loadingDotsImage from '../../assets/images/loadingbtn.svg';
import loadingDotsBlueImage from '../../assets/images/loadingbtn_blue.svg';
import loadingDotsWhiteImage from '../../assets/images/loadingbtn_white.svg';
import { Pressable, StyleSheet, Text } from 'react-native';
import type { PressableProps } from 'react-native';
import { Image } from 'expo-image';
import { primitive, semantic } from '@/styles/colors';
import { padding, radius } from '@/styles/measurement';
import { fontSize, fontWeight, letterSpacing, lineHeight } from '@/styles/typography';

// TODO: 피그마에서 아직 확인하지 않은 값입니다. 확인 후 토큰으로 교체해야 합니다.
const unconfirmed = {
  primaryLoadingBackground: semantic.action.pressed,
  secondaryLoadingBackground: semantic.surface.default,
};

export type ActionButtonSize = 'L' | 'M' | 'S';
/** primary: 파란 채움, secondary: 연한 배경, subtle: 더 옅은 배경(바텀시트 취소), cancel: 연한 배경에 진한 글씨(수업 종료 취소), neutral: 회색 취소, text: 배경 없는 링크, danger: 되돌릴 수 없는 동작 */
export type ActionButtonVariant =
  'primary' | 'secondary' | 'subtle' | 'cancel' | 'neutral' | 'text' | 'danger';

export type ActionButtonProps = Omit<PressableProps, 'style' | 'children'> & {
  label: string;
  /** L: 가로 꽉 참, M: 96, S: 72 */
  size?: ActionButtonSize;
  /** 높이·글자 크기는 유지하고 부모 너비를 채웁니다. */
  fullWidth?: boolean;
  variant?: ActionButtonVariant;
  /** primary 버튼의 기본 파란색 농도. strong은 진한 파란색을 사용합니다. */
  tone?: 'default' | 'strong';
  /** true면 글씨 대신 로딩 점을 보여 주고 누를 수 없게 합니다. */
  loading?: boolean;
  /** 필수 입력 안내 CTA처럼 비활성이어도 파란 배경·흰 글씨를 유지하는 경우에 사용합니다. */
  disabledAppearance?: 'muted' | 'brand';
  /** 바텀시트의 완료(56) 아래 취소처럼, 시안의 버튼 높이가 54인 경우에 사용합니다. */
  short?: boolean;
};

const variants = {
  primary: {
    background: semantic.action.default,
    pressedBackground: semantic.action.pressed,
    loadingBackground: unconfirmed.primaryLoadingBackground,
    disabledBackground: semantic.action.disabled,
    text: semantic.text.default.inverse,
    disabledText: semantic.text.default.weak,
    dots: loadingDotsImage,
  },
  neutral: {
    background: semantic.surface.disabled,
    pressedBackground: semantic.surface.default,
    loadingBackground: semantic.surface.disabled,
    disabledBackground: semantic.surface.disabled,
    text: semantic.text.default.weak,
    disabledText: semantic.text.default.weak,
    dots: loadingDotsBlueImage,
  },
  text: {
    background: 'transparent',
    pressedBackground: semantic.surface.default,
    loadingBackground: 'transparent',
    disabledBackground: 'transparent',
    text: semantic.text.brand.assistive,
    disabledText: semantic.text.default.weak,
    dots: loadingDotsBlueImage,
  },
  danger: {
    background: primitive.red[250],
    pressedBackground: primitive.red[300],
    loadingBackground: primitive.red[300],
    disabledBackground: semantic.action.disabled,
    text: semantic.text.default.inverse,
    disabledText: semantic.text.default.weak,
    dots: loadingDotsWhiteImage,
  },
  secondary: {
    background: semantic.surface.default,
    pressedBackground: semantic.surface.default,
    loadingBackground: unconfirmed.secondaryLoadingBackground,
    disabledBackground: semantic.surface.disabled,
    text: semantic.text.brand.assistive,
    disabledText: semantic.text.default.weak,
    dots: loadingDotsBlueImage,
  },
  subtle: {
    background: semantic.surface.subtle,
    pressedBackground: semantic.surface.default,
    loadingBackground: semantic.surface.subtle,
    disabledBackground: semantic.surface.disabled,
    text: semantic.text.brand.assistive,
    disabledText: semantic.text.default.weak,
    dots: loadingDotsBlueImage,
  },
  cancel: {
    background: semantic.surface.default,
    pressedBackground: semantic.surface.default,
    loadingBackground: semantic.surface.default,
    disabledBackground: semantic.surface.disabled,
    text: semantic.text.default.neutral,
    disabledText: semantic.text.default.weak,
    dots: loadingDotsBlueImage,
  },
};

export function ActionButton({
  label,
  size = 'L',
  fullWidth = false,
  variant = 'primary',
  tone = 'default',
  disabled,
  loading = false,
  disabledAppearance = 'muted',
  short = false,
  ...props
}: ActionButtonProps) {
  const v = variants[variant];
  const background = (pressed: boolean) => {
    if (disabled)
      return disabledAppearance === 'brand' ? semantic.action.pressed : v.disabledBackground;
    if (loading) return v.loadingBackground;
    return pressed
      ? v.pressedBackground
      : variant === 'primary' && tone === 'strong'
        ? semantic.action.pressed
        : v.background;
  };

  return (
    <Pressable
      {...props}
      role="button"
      accessibilityLabel={label}
      disabled={disabled || loading}
      aria-disabled={disabled || loading || undefined}
      aria-busy={loading || undefined}
      style={({ pressed }) => [
        s.base,
        sizes[size],
        fullWidth && s.fullWidth,
        short && s.short,
        { backgroundColor: background(pressed) },
      ]}
    >
      {loading ? (
        <Image source={v.dots} style={s.dots} loading="eager" />
      ) : (
        <Text
          style={[
            s.label,
            labels[size],
            {
              color: disabled
                ? disabledAppearance === 'brand'
                  ? semantic.text.default.inverse
                  : v.disabledText
                : v.text,
            },
          ]}
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
}

const s = StyleSheet.create({
  fullWidth: { width: '100%' },
  short: { height: 54, paddingVertical: padding[12] },
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.small,
  },
  label: { fontWeight: fontWeight.semiBold, textAlign: 'center' },
  dots: { width: 23, height: 6 },
});

const sizes = StyleSheet.create({
  L: { width: '100%', height: 56, paddingVertical: padding[16] },
  M: { width: 96, height: 42, padding: padding[12] },
  S: { width: 72, height: 34, paddingVertical: padding[8], paddingHorizontal: padding[8] },
});

const labels = StyleSheet.create({
  L: {
    fontWeight: fontWeight.bold,
    fontSize: fontSize[18],
    lineHeight: lineHeight[16],
    letterSpacing: letterSpacing.normal,
  },
  M: {
    fontSize: fontSize[14],
    lineHeight: lineHeight[13],
    letterSpacing: letterSpacing.none,
  },
  S: {
    fontSize: fontSize[13],
    lineHeight: lineHeight[13],
    letterSpacing: letterSpacing.none,
  },
});
